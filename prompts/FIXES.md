1) I used an online tool to manually create the ASCII art in main.py /function printFullReport(). The model was not able to generate it itself.

2) In main.py, the code line : const sheetName = workbook.SheetNames[0];
The model initially assummed a sheetName to be provided with workbook.SheetName, I went through execution time errors to debug this and fix.

3) In tsconfig.json, it was necessary to add "dom" in the line: "lib": ["es2020", "dom"],
it was missing from the initial file, needed to configure environment.
