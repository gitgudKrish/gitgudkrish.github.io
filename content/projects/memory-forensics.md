title: Memory forensics of fileless malware
order: 2
when: 2025
kind: academic project
color: paper
summary: Hid a Meterpreter payload inside spoolsv.exe in a Windows 10 lab, then found it again in RAM with Volatility 3.
tools: volatility 3, metasploit, autopsy, wireshark, dumpit
image: /assets/projects/memory-forensics.jpg
repo:
demo:
published: yes

## The question

Fileless malware runs from memory and can leave very little on the disk. If all you have is a copy of the machine's memory, what can you still prove?

I built both sides in a controlled Windows 10 lab: first the attack, then the investigation.

## The attack

```flow
meterpreter | the payload
spoolsv.exe | hollowed out to carry it
SYSTEM | privileges escalated
tcp/443 | command channel, dressed as https
```

## What memory gave away

- Memory regions inside the print spooler that had no business being there
- Parent and child processes that did not belong together
- A live command-and-control connection over TCP 443

```capture
$ vol -f mem.raw windows.malfind
# Process      Protection              Hexdump
! spoolsv.exe  PAGE_EXECUTE_READWRITE  4d 5a 90 00  MZ..
# private, executable, starts with MZ. not a printer driver.
$ vol -f mem.raw windows.netscan
* TCPv4  :443  ESTABLISHED  spoolsv.exe
# the spooler does not print things to the internet, friend.
```

## Covering the tracks, and uncovering them

The second half was anti-forensics. These are the traces it left behind:

- NTFS timestamps that had been changed
- Registry hives taken off the machine
- Event logs that had been cleared
- Deleted files, recovered with Autopsy

## In MITRE ATT&CK terms

- **T1055.012** process hollowing
- **T1070.001** clear Windows event logs
- **T1070.004** file deletion
- **T1070.006** timestomping

<!-- krish: add your own screenshots or real volatility output here, and what surprised you. -->
