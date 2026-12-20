using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Windows.Forms;

[assembly: AssemblyTitle("Quillplane")]
[assembly: AssemblyDescription("Quillplane - offline handwriting editor")]
[assembly: AssemblyProduct("Quillplane")]
[assembly: AssemblyCopyright("Quillplane contributors, MIT. Latin data under SIL OFL 1.1. Chinese data under Arphic Public License.")]
[assembly: AssemblyVersion("2.2.0.0")]
[assembly: AssemblyFileVersion("2.2.0.0")]

internal static class Launcher
{
    static byte[] Payload()
    {
        using (Stream source = Assembly.GetExecutingAssembly().GetManifestResourceStream("Quillplane.html"))
        using (MemoryStream data = new MemoryStream())
        {
            source.CopyTo(data);
            return data.ToArray();
        }
    }

    static string Digest(byte[] data)
    {
        using (SHA256 h = SHA256.Create())
            return BitConverter.ToString(h.ComputeHash(data)).Replace("-", "");
    }

    static string Page()
    {
        byte[] content = Payload();
        string id = Digest(content);
        string root = Path.GetTempPath();
        if (String.IsNullOrEmpty(root)) throw new IOException("Local application data is unavailable.");
        string dir = Path.Combine(root, "Quillplane", "Offline", id.Substring(0,16));
        Directory.CreateDirectory(dir);
        string file = Path.Combine(dir, "Quillplane.html");
        if (!File.Exists(file))
        {
            string temp = Path.Combine(dir, Path.GetRandomFileName());
            try
            {
                File.WriteAllBytes(temp, content);
                try { File.Move(temp, file); }
                catch (IOException) { if (!File.Exists(file)) throw; }
            }
            finally { if (File.Exists(temp)) File.Delete(temp); }
        }
        if (new FileInfo(file).Length != content.Length || Digest(File.ReadAllBytes(file)) != id)
            throw new IOException("Cached page differs from the embedded copy. Rename this file and reopen Quillplane:\n" + file);
        return file;
    }

    static string Browser()
    {
        string[] roots = {
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
            Environment.GetEnvironmentVariable("ProgramW6432"),
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)
        };
        foreach (string app in new [] { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" })
            foreach (string root in roots)
                if (!String.IsNullOrEmpty(root) && Path.IsPathRooted(root))
                {
                    string exe = Path.Combine(root, app);
                    if (File.Exists(exe)) return exe;
                }
        return null;
    }

    [STAThread]
    static int Main(string[] args)
    {
        bool verify = args.Length == 1 && args[0] == "--verify";
        try
        {
            string page = Page();
            string browser = Browser();
            if (verify) return browser == null ? 2 : 0;
            if (browser != null)
            {
                var start = new ProcessStartInfo(browser, "--app=\"" + new Uri(page).AbsoluteUri + "\" --window-size=1360,900");
                start.UseShellExecute = false;
                try { Process.Start(start); return 0; }
                catch (System.ComponentModel.Win32Exception) { /* Try the registered HTML application. */ }
            }
            Process.Start(new ProcessStartInfo(page) { UseShellExecute = true });
            return 0;
        }
        catch (Exception ex)
        {
            if (verify) Console.Error.WriteLine(ex.ToString()); else MessageBox.Show(ex.Message, "Quillplane", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}

