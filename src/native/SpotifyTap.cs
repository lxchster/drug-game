// Hands the game the live sound of ONE application (the Spotify app) so it can be
// played from the in-game radio.
//
//   * Uses the Windows "process loopback" API, so no other program's audio is heard.
//   * While running, it turns that application's own volume almost to zero so you do
//     not hear it twice, and amplifies the captured copy back up.
//   * Audio goes straight to standard output. Nothing is recorded or saved.
//   * The original volume is restored when the game closes the pipe, and again on the
//     next start if the previous run was killed.
//
// Usage: SpotifyTap.exe <processName> <sampleRate> <stateFile> [restore]
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

static class SpotifyTap
{
    const float Duck = 0.001f;

    static volatile bool stopping;
    static string stateFile;
    static string processName;

    [STAThread]
    static int Main(string[] args)
    {
        processName = args.Length > 0 ? args[0] : "Spotify";
        // "restore" mode: only undo a volume change left over from an interrupted run
        if (args.Length > 3 && args[3] == "restore")
        {
            var repair = new Thread(() => { if (File.Exists(args[2])) new Ducker(args[2]).Restore(); });
            repair.SetApartmentState(ApartmentState.MTA);
            repair.Start();
            repair.Join();
            return 0;
        }
        int rate = args.Length > 1 ? int.Parse(args[1], CultureInfo.InvariantCulture) : 48000;
        stateFile = args.Length > 2 ? args[2] : Path.Combine(Path.GetTempPath(), "altered-audio-state.txt");

        // the pipe closing means the game wants us gone
        var watch = new Thread(() =>
        {
            try { var input = Console.OpenStandardInput(); var b = new byte[64]; while (input.Read(b, 0, b.Length) > 0) { } }
            catch (Exception) { }
            stopping = true;
        });
        watch.IsBackground = true;
        watch.Start();

        var worker = new Thread(() => Run(rate));
        worker.SetApartmentState(ApartmentState.MTA);
        worker.Start();
        worker.Join();
        return 0;
    }

    static void Say(string text) { Console.Error.WriteLine(text); Console.Error.Flush(); }

    static void Run(int rate)
    {
        var ducker = new Ducker(stateFile);
        var output = Console.OpenStandardOutput();
        try
        {
            while (!stopping)
            {
                int root = FindRoot(processName);
                if (root == 0) { Say("WAITING"); Sleep(1000); continue; }
                try { Capture(root, rate, output, ducker); }
                catch (IOException) { break; }
                catch (Exception e) { Say("ERROR " + e.Message.Replace('\n', ' ')); Sleep(1500); }
            }
        }
        finally { ducker.Restore(); }
    }

    static void Sleep(int ms) { for (int t = 0; t < ms && !stopping; t += 50) Thread.Sleep(50); }

    static void Capture(int pid, int rate, Stream output, Ducker ducker)
    {
        var client = ActivateLoopback(pid);
        var format = new WaveFormat
        {
            formatTag = 3, channels = 2, samplesPerSec = rate, bitsPerSample = 32,
            blockAlign = 8, avgBytesPerSec = rate * 8, size = 0
        };
        const uint Loopback = 0x00020000, EventCallback = 0x00040000, AutoConvert = 0x80000000, DefaultQuality = 0x08000000;
        var empty = Guid.Empty;
        Check(client.Initialize(0, Loopback | EventCallback | AutoConvert | DefaultQuality, 2000000, 0, ref format, ref empty));
        var ready = new AutoResetEvent(false);
        Check(client.SetEventHandle(ready.SafeWaitHandle.DangerousGetHandle()));
        object service;
        var iid = typeof(IAudioCaptureClient).GUID;
        Check(client.GetService(ref iid, out service));
        var capture = (IAudioCaptureClient)service;

        var family = Family(pid);
        ducker.Apply(family, Duck);
        Check(client.Start());
        Say("READY " + pid);
        var clock = Stopwatch.StartNew();
        var samples = new float[0];
        try
        {
            while (!stopping)
            {
                ready.WaitOne(100);
                uint next;
                Check(capture.GetNextPacketSize(out next));
                while (next > 0 && !stopping)
                {
                    IntPtr data; uint frames, flags; ulong position, time;
                    Check(capture.GetBuffer(out data, out frames, out flags, out position, out time));
                    int count = (int)frames * 2;
                    if (samples.Length < count) samples = new float[count];
                    if ((flags & 2) != 0) Array.Clear(samples, 0, count);
                    else
                    {
                        Marshal.Copy(data, samples, 0, count);
                        // Safety: a packet louder than anything the turned-down app could produce
                        // means it is NOT turned down right now, so it must not be amplified.
                        float gain = ducker.Gain, loudest = 0f;
                        for (int i = 0; i < count; i++) loudest = Math.Max(loudest, Math.Abs(samples[i]));
                        if (loudest > Duck * 2f) gain = 1f;
                        for (int i = 0; i < count; i++) samples[i] = Math.Max(-1f, Math.Min(1f, samples[i] * gain));
                    }
                    Check(capture.ReleaseBuffer(frames));
                    var bytes = new byte[count * 4];
                    Buffer.BlockCopy(samples, 0, bytes, 0, bytes.Length);
                    output.Write(bytes, 0, bytes.Length);
                    output.Flush();
                    Check(capture.GetNextPacketSize(out next));
                }
                // new audio sessions appear when playback starts
                if (clock.ElapsedMilliseconds > 700)
                {
                    clock.Restart();
                    if (!Alive(pid)) break;
                    family = Family(pid);
                    ducker.Apply(family, Duck);
                }
            }
        }
        finally { client.Stop(); }
    }

    static bool Alive(int pid)
    {
        try { return !Process.GetProcessById(pid).HasExited; }
        catch (ArgumentException) { return false; }
        catch (Exception) { return true; }
    }

    static void Check(int hr) { if (hr < 0) Marshal.ThrowExceptionForHR(hr); }

    /* ---------------- process tree ---------------- */

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    struct ProcessEntry
    {
        public uint size, usage, pid; public IntPtr heap; public uint module, threads, parent; public int priority; public uint flags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string exe;
    }
    [DllImport("kernel32.dll")] static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint pid);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, EntryPoint = "Process32FirstW")] static extern bool Process32First(IntPtr snap, ref ProcessEntry e);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, EntryPoint = "Process32NextW")] static extern bool Process32Next(IntPtr snap, ref ProcessEntry e);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);

    static List<ProcessEntry> Snapshot()
    {
        var list = new List<ProcessEntry>();
        var snap = CreateToolhelp32Snapshot(2, 0);
        var e = new ProcessEntry();
        e.size = (uint)Marshal.SizeOf(typeof(ProcessEntry));
        if (Process32First(snap, ref e)) do { list.Add(e); } while (Process32Next(snap, ref e));
        CloseHandle(snap);
        return list;
    }

    static int FindRoot(string name)
    {
        var exe = name + ".exe";
        var mine = Snapshot().FindAll(p => string.Equals(p.exe, exe, StringComparison.OrdinalIgnoreCase));
        foreach (var p in mine)
            if (!mine.Exists(q => q.pid == p.parent)) return (int)p.pid;
        return 0;
    }

    static HashSet<int> Family(int root)
    {
        var all = Snapshot();
        var set = new HashSet<int> { root };
        bool grew = true;
        while (grew)
        {
            grew = false;
            foreach (var p in all) if (set.Contains((int)p.parent) && set.Add((int)p.pid)) grew = true;
        }
        return set;
    }

    /* ---------------- turning the original down ---------------- */

    class Ducker
    {
        readonly string file;
        float original = -1f;
        public volatile float Gain = 1f;

        public Ducker(string file) { this.file = file; }

        public void Apply(HashSet<int> pids, float level)
        {
            float saved = -1f;
            try { if (File.Exists(file)) saved = float.Parse(File.ReadAllText(file), CultureInfo.InvariantCulture); }
            catch (Exception) { }
            ForEach(pids, volume =>
            {
                float now; volume.GetMasterVolume(out now);
                if (original < 0f)
                {
                    // already turned down means an earlier run never restored it
                    original = now > level * 4 ? now : (saved > 0f ? saved : 1f);
                    try { File.WriteAllText(file, original.ToString(CultureInfo.InvariantCulture)); }
                    catch (Exception) { }
                }
                if (Math.Abs(now - level) > level * 0.2f) { var ctx = Guid.Empty; volume.SetMasterVolume(level, ref ctx); }
                // the capture follows the application volume, so scale it back up
                Gain = 1f / level;
            });
        }

        // Put the volume back. The note file is only removed once a running copy of the
        // app has really been restored; otherwise a later run finishes the job.
        public void Restore()
        {
            float level = original;
            try { if (level < 0f && File.Exists(file)) level = float.Parse(File.ReadAllText(file), CultureInfo.InvariantCulture); }
            catch (Exception) { }
            if (level < 0f) return;
            int root = FindRoot(processName);
            if (root == 0) return;
            int restored = 0;
            ForEach(Family(root), volume =>
            {
                var ctx = Guid.Empty;
                if (volume.SetMasterVolume(level, ref ctx) >= 0) restored++;
            });
            if (restored == 0) return;
            try { File.Delete(file); }
            catch (Exception) { }
            original = -1f;
        }

        static void ForEach(HashSet<int> pids, Action<ISimpleAudioVolume> action)
        {
            var devices = (IMMDeviceEnumerator)new MMDeviceEnumerator();
            IMMDeviceCollection all;
            Check(devices.EnumAudioEndpoints(0, 1, out all));
            int n; all.GetCount(out n);
            for (int d = 0; d < n; d++)
            {
                IMMDevice device; all.Item(d, out device);
                var iid = typeof(IAudioSessionManager2).GUID;
                object o;
                if (device.Activate(ref iid, 23, IntPtr.Zero, out o) < 0) continue;
                IAudioSessionEnumerator sessions;
                ((IAudioSessionManager2)o).GetSessionEnumerator(out sessions);
                int count; sessions.GetCount(out count);
                for (int i = 0; i < count; i++)
                {
                    IAudioSessionControl2 control; sessions.GetSession(i, out control);
                    uint pid; control.GetProcessId(out pid);
                    if (pids.Contains((int)pid)) action((ISimpleAudioVolume)control);
                }
            }
        }
    }

    /* ---------------- process loopback activation ---------------- */

    [StructLayout(LayoutKind.Sequential)]
    struct ActivationParams { public int type; public int pid; public int mode; }

    [StructLayout(LayoutKind.Sequential)]
    struct PropVariantBlob { public ushort vt, r1, r2, r3; public int size; public IntPtr data; }

    [DllImport("Mmdevapi.dll", ExactSpelling = true, PreserveSig = false)]
    static extern void ActivateAudioInterfaceAsync([MarshalAs(UnmanagedType.LPWStr)] string path, ref Guid iid, IntPtr parameters,
        IActivateCompletion handler, out IActivateOperation operation);

    class Completion : IActivateCompletion, IAgileObject
    {
        public readonly ManualResetEvent Done = new ManualResetEvent(false);
        public void ActivateCompleted(IActivateOperation operation) { Done.Set(); }
    }

    static IAudioClient ActivateLoopback(int pid)
    {
        var p = new ActivationParams { type = 1, pid = pid, mode = 0 };   // include the whole process tree
        var pp = Marshal.AllocHGlobal(Marshal.SizeOf(p));
        Marshal.StructureToPtr(p, pp, false);
        var prop = new PropVariantBlob { vt = 65, size = Marshal.SizeOf(p), data = pp };
        var propPtr = Marshal.AllocHGlobal(Marshal.SizeOf(prop));
        Marshal.StructureToPtr(prop, propPtr, false);
        try
        {
            var handler = new Completion();
            var iid = typeof(IAudioClient).GUID;
            IActivateOperation operation;
            ActivateAudioInterfaceAsync("VAD\\Process_Loopback", ref iid, propPtr, handler, out operation);
            if (!handler.Done.WaitOne(5000)) throw new TimeoutException("audio activation timed out");
            int hr; object result;
            operation.GetActivateResult(out hr, out result);
            Check(hr);
            return (IAudioClient)result;
        }
        finally { Marshal.FreeHGlobal(propPtr); Marshal.FreeHGlobal(pp); }
    }
}

/* ---------------- Windows audio interfaces ---------------- */

[StructLayout(LayoutKind.Sequential, Pack = 2)]
struct WaveFormat { public short formatTag, channels; public int samplesPerSec, avgBytesPerSec; public short blockAlign, bitsPerSample, size; }

[ComImport, Guid("94ea2b94-e9cc-49e0-c0ff-ee64ca8f5b90"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAgileObject { }

[ComImport, Guid("41D949AB-9862-444A-80F6-C261334DA5EB"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IActivateCompletion { void ActivateCompleted(IActivateOperation operation); }

[ComImport, Guid("72A22D78-CDE4-431D-B8CC-843A71199B6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IActivateOperation { void GetActivateResult(out int result, [MarshalAs(UnmanagedType.IUnknown)] out object activated); }

[ComImport, Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioClient
{
    [PreserveSig] int Initialize(int shareMode, uint flags, long duration, long periodicity, ref WaveFormat format, ref Guid session);
    [PreserveSig] int GetBufferSize(out uint frames);
    [PreserveSig] int GetStreamLatency(out long latency);
    [PreserveSig] int GetCurrentPadding(out uint frames);
    [PreserveSig] int IsFormatSupported(int shareMode, IntPtr format, IntPtr closest);
    [PreserveSig] int GetMixFormat(out IntPtr format);
    [PreserveSig] int GetDevicePeriod(out long def, out long min);
    [PreserveSig] int Start();
    [PreserveSig] int Stop();
    [PreserveSig] int Reset();
    [PreserveSig] int SetEventHandle(IntPtr handle);
    [PreserveSig] int GetService(ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object service);
}

[ComImport, Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioCaptureClient
{
    [PreserveSig] int GetBuffer(out IntPtr data, out uint frames, out uint flags, out ulong position, out ulong time);
    [PreserveSig] int ReleaseBuffer(uint frames);
    [PreserveSig] int GetNextPacketSize(out uint frames);
}

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
class MMDeviceEnumerator { }

[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator { [PreserveSig] int EnumAudioEndpoints(int flow, int state, out IMMDeviceCollection devices); }

[ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceCollection
{
    [PreserveSig] int GetCount(out int count);
    [PreserveSig] int Item(int index, out IMMDevice device);
}

[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice { [PreserveSig] int Activate(ref Guid iid, int context, IntPtr parameters, [MarshalAs(UnmanagedType.IUnknown)] out object result); }

[ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionManager2
{
    [PreserveSig] int GetAudioSessionControl(IntPtr session, int flags, out IntPtr control);
    [PreserveSig] int GetSimpleAudioVolume(IntPtr session, int flags, out IntPtr volume);
    [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator sessions);
}

[ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionEnumerator
{
    [PreserveSig] int GetCount(out int count);
    [PreserveSig] int GetSession(int index, out IAudioSessionControl2 session);
}

[ComImport, Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioSessionControl2
{
    [PreserveSig] int GetState(out int state);
    [PreserveSig] int GetDisplayName(out IntPtr name);
    [PreserveSig] int SetDisplayName(IntPtr name, IntPtr context);
    [PreserveSig] int GetIconPath(out IntPtr path);
    [PreserveSig] int SetIconPath(IntPtr path, IntPtr context);
    [PreserveSig] int GetGroupingParam(out Guid group);
    [PreserveSig] int SetGroupingParam(IntPtr group, IntPtr context);
    [PreserveSig] int RegisterAudioSessionNotification(IntPtr events);
    [PreserveSig] int UnregisterAudioSessionNotification(IntPtr events);
    [PreserveSig] int GetSessionIdentifier(out IntPtr id);
    [PreserveSig] int GetSessionInstanceIdentifier(out IntPtr id);
    [PreserveSig] int GetProcessId(out uint pid);
}

[ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ISimpleAudioVolume
{
    [PreserveSig] int SetMasterVolume(float level, ref Guid context);
    [PreserveSig] int GetMasterVolume(out float level);
}
