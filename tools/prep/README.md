# Source prep (runs on your own machine, no AI)

`prep_sources.py` does the mechanical part of transcription for free, so Claude
spends its usage only on reading the drawings:

- renders every page (100 dpi) plus a copy with an inch grid, the units ValveLab layouts use;
- extracts text with positions: exact text from vector PDFs, OCR from scans (hints only:
  OCR misreads hand lettering, so values must still be read from the image);
- guesses what each page is (schematic, layout, parts list, text, photo);
- flags duplicate scans and documents that look like the same circuit;
- writes `summary.md` per document and `index.md` / `index.json` for the collection.

## Setup on Windows 10

1. Install Python 3.10 or newer from https://www.python.org/downloads/ (tick **Add python.exe to PATH**).
2. In PowerShell, from the repo folder:

   ```powershell
   cd tools\prep
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1      # if blocked: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   pip install -r requirements.txt
   ```

## Run

```powershell
python prep_sources.py "D:\Amps" "D:\Amps-prepared"                    # everything
python prep_sources.py "D:\Amps" "D:\Amps-prepared" --only "Harvard"   # just matching files
python prep_sources.py "D:\Amps" "D:\Amps-prepared" --no-ocr           # fast pass, no OCR
```

OCR takes roughly 10 seconds a page on a typical CPU. The script can be stopped and run
again; it skips documents it has already done. Open `D:\Amps-prepared\index.md` to see what
was found.

Keep the output out of the repo: it is derived from the source scans, which are never committed.

The same script runs on macOS and Linux (`python3 -m venv .venv && source .venv/bin/activate`).
