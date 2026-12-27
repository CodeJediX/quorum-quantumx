"""Standalone Android SDK build. Run python android/build.py from the repo."""

from pathlib import Path
import os, subprocess as sp, shutil, zipfile, secrets

root = Path(__file__).resolve().parent
os.chdir(root)
sdk = Path(
    os.environ.get("ANDROID_HOME")
    or os.environ.get("ANDROID_SDK_ROOT")
    or Path.home() / "AppData/Local/Android/Sdk"
)
jdk = Path(os.environ.get("JAVA_HOME") or "C:/Program Files/Android/Android Studio/jbr")
bt = sdk / "build-tools" / os.environ.get("BUILD_TOOLS", "35.0.1")
jar = sdk / "platforms/android-35/android.jar"
out = root / "out"
work = out / "build"
if work.exists():
    shutil.rmtree(work)
for name in ("classes", "assets", "dex", "gen"):
    (work / name).mkdir(parents=True, exist_ok=True)


def run(*args):
    sp.run([str(a) for a in args], check=True)


def java(tool):
    return jdk / "bin" / tool


for f in [
    "final.json",
    "development.json",
    "validation.json",
    "replications.json",
    "design.pdf",
    "report.pdf",
]:
    shutil.copyfile(root.parent / "public" / f, work / "assets" / f)
run(bt / "aapt2", "compile", "--dir", "res", "-o", work / "res.zip")
run(
    bt / "aapt2",
    "link",
    "-I",
    jar,
    "--manifest",
    "AndroidManifest.xml",
    "-A",
    work / "assets",
    "--java",
    work / "gen",
    "-o",
    work / "base.apk",
    work / "res.zip",
)
run(
    java("javac"),
    "-encoding",
    "UTF-8",
    "-source",
    "8",
    "-target",
    "8",
    "-Xlint:-options",
    "-bootclasspath",
    os.pathsep.join(map(str, [jar, bt / "core-lambda-stubs.jar"])),
    "-d",
    work / "classes",
    *Path("src").glob("*.java"),
    *(work / "gen").rglob("*.java")
)
run(java("jar"), "cf", work / "code.jar", "-C", work / "classes", ".")
run(
    java("java"),
    "-cp",
    bt / "lib/d8.jar",
    "com.android.tools.r8.D8",
    "--release",
    "--lib",
    jar,
    "--min-api",
    "26",
    "--output",
    work / "dex",
    work / "code.jar",
)
with zipfile.ZipFile(work / "base.apk", "a") as z:
    z.write(work / "dex/classes.dex", "classes.dex", compress_type=zipfile.ZIP_DEFLATED)
    z.write(root.parent / "docs/demo.mp4", "assets/demo.mp4")
    z.write(root.parent / "docs/walkthrough.mp4", "assets/walkthrough.mp4")
run(bt / "zipalign", "-f", "4", work / "base.apk", work / "aligned.apk")
# Use a local per-developer certificate, never a shared signing key in source.
private = Path.home() / ".android" / "quorum-release"
private.mkdir(mode=0o700, parents=True, exist_ok=True)
ks = private / "signing.p12"
pw = private / "signing.pass"
if not ks.exists():
    if not pw.exists():
        pw.write_text(secrets.token_urlsafe(36), encoding="ascii")
        pw.chmod(0o600)
    run(
        java("keytool"),
        "-genkeypair",
        "-storetype",
        "PKCS12",
        "-keystore",
        ks,
        "-storepass:file",
        pw,
        "-alias",
        "quorum",
        "-keyalg",
        "RSA",
        "-keysize",
        "3072",
        "-validity",
        "10000",
        "-dname",
        "CN=QUORUM, O=QuantumX",
    )
apk = out / "QUORUM-Android.apk"
sign = [java("java"), "-jar", bt / "lib/apksigner.jar"]
run(
    *sign,
    "sign",
    "--ks",
    ks,
    "--ks-pass",
    "file:" + str(pw),
    "--out",
    apk,
    work / "aligned.apk"
)
run(*sign, "verify", "--verbose", apk)
print(apk, apk.stat().st_size, "bytes")
