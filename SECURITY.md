# Security

workbench86 runs entirely in your browser. There is no server and no account: your files stay in the browser or in a folder you choose, and the page talks to the board only over a serial port you pick yourself.

## Reporting a problem

Please do not open a public issue for a security problem. Report it privately on GitHub instead: open the **Security** tab of this repository and choose **Report a vulnerability**. Only the maintainer sees the report.

It helps to include what happens, the steps or a file that shows it, and your browser and its version.

You will get an answer within a week. The fix goes out with the next release and the CHANGELOG says what was fixed. Tell me if you would like to be credited by name.

## What counts

- Script running on the page because of a file, a zip, a Markdown document, a link, or something received over the serial port.
- Bytes sent to the board when you did not ask for it (no Upload and Run, G, T or typed command).
- A file that freezes the page or that changes or loses your other files.

## Supported version

Only the live site at <https://natozenbilek.github.io/workbench86/>, that is the latest commit on `main`. Fixes are not made to older commits.
