/* ─────────────────────────────────────────────────────────────
   everything you'd want to edit lives in this file.
   the layout reads from here; you shouldn't need to touch main.js.
   ───────────────────────────────────────────────────────────── */
window.SITE = {
  name: "Krish Shrestha",
  email: "Krishshrestha768@gmail.com",
  phone: "+977 976-323-1786",          // shown on the page
  tel: "+9779763231786",               // what the phone dials
  github: "https://github.com/gitgudKrish",
  linkedin: "https://linkedin.com/in/krishshrestha768/",
  cv: "cv/Krish-Shrestha-CV.pdf",
  defaultPayload: "hi krish, saw your site",

  /* the 30-second version (the "quick read" card). keep it short: it's for busy people. */
  profile: {
    title: "Cloud security & networking",
    now: "Cyber Security Research & Validation Trainee at SecureIQ Lab",
    summary: "I validate SD-WAN, SSE and ZTNA for cloud-delivered security, test APIs, and automate networks with Ansible and Python. Heading toward cloud security architecture.",
    status: "open to cloud security & networking roles",
    location: "Kathmandu, Nepal",
    skills: [
      ["networking", "SD-WAN · SSE · ZTNA · TCP/IP · VLANs · VPN · NAT · FortiGate"],
      ["systems", "Linux · Windows · Docker · Apache / Nginx · LVM / NFS · VirtualBox / VMware"],
      ["automation & cloud", "Ansible · Python · Django · Git · AWS"],
      ["security", "VAPT · Nmap · Burp · Metasploit · Wireshark · Volatility 3 · MITRE ATT&CK"],
      ["monitoring", "Zabbix · alerting · dashboards"],
    ],
    education: "BSc (Hons) Computer Networking & IT Security · Islington College / London Met · 2023–2026",
    training: "AWS ×4 (foundations, architecture, operations, security) · DevOps Foundations, 2025",
  },

  /* L6 — presentation */
  whoami: [
    ["role", "security research & validation @ secureiq lab"],
    ["focus", "sd-wan · sse · ztna · api testing"],
    ["aiming", "cloud security architect"],
    ["studied", "bsc (hons) networking & it security, 2026"],
    ["base", "kathmandu, nepal"],
    ["pets", "1 cat (linus)"],
  ],

  /* L5 — sessions (experience). end: null = still open. points: 2–3 short lines, no more. */
  sessions: [
    { org: "secureiq lab", role: "cyber security research & validation trainee", start: "2026-06", end: null,
      points: ["validate sd-wan tunnels, traffic steering and failover", "test ztna policies: right users in, wrong ones out", "api testing in postman: responses, errors, auth"] },
    { org: "datahub", role: "systems & network trainee", start: "2026-01", end: "2026-06",
      points: ["mapped the data centre + dr site, physical and logical", "fortigate rules & nat, zabbix alerting, nfs / lvm", "built a hardened multi-server virtual lab"] },
    { org: "inred labs", role: "offensive security intern", start: "2025-07", end: "2025-10",
      points: ["full vapt cycle: recon → exploitation → report", "osint, google dorking, dns enumeration"] },
    { org: "dusit princess nepal", role: "networking & it support intern", start: "2024-08", end: "2024-11",
      points: ["vlans and segmentation on a live hotel network", "l1 / l2 troubleshooting, packet tracer dry-runs"] },
  ],

  /* L4 — segments (projects) */
  projects: [
    { id: "luminet", title: "Luminet", when: "2025 — 2026", tag: "final year project", sport: 51515, len: 1460,
      tags: ["django", "ansible", "python", "git", "cisco · arista · mikrotik"],
      body: ["One web GUI that configures Cisco, Arista and MikroTik through Ansible: VLANs, ports, backups, one-click rollback. Role-based access, audit log, encrypted configs in Git."],
      log: [
        ["cmd", "ansible-playbook -i inventory/ vlan-push.yml --limit core-*"],
        ["dim", "PLAY [core-*] ***********************************"],
        ["", "TASK [gather vendor facts] ............... ok"],
        ["hi", "TASK [cisco_ios : create vlan 42] ........ changed"],
        ["hi", "TASK [arista_eos : create vlan 42] ....... changed"],
        ["hi", "TASK [mikrotik : create vlan 42] ......... changed"],
        ["", "TASK [audit : write job record] .......... ok"],
        ["dim", "PLAY RECAP **************************************"],
        ["ok", "core-sw-01   ok=4 changed=1 failed=0"],
        ["ok", "core-sw-02   ok=4 changed=1 failed=0"],
        ["ok", "mkt-edge-01  ok=4 changed=1 failed=0"],
        ["dim", "# 3 switches. 1 vlan. 0 ssh sessions. friday, saved."],
      ] },
    { id: "forensics", title: "Memory forensics of fileless malware", when: "2025 · academic", tag: "volatility 3", sport: 49871, len: 1380,
      tags: ["volatility 3", "metasploit", "autopsy", "wireshark"],
      body: ["Hid a Meterpreter payload inside spoolsv.exe in a Windows 10 lab, then found it again in RAM with Volatility 3: injected code, a C2 channel on 443, and the anti-forensics used to cover it."],
      log: [
        ["cmd", "vol -f mem.raw windows.malfind"],
        ["dim", "Process      PID   Protection              Hexdump"],
        ["bad", "spoolsv.exe  1428  PAGE_EXECUTE_READWRITE  4d 5a 90 00  MZ.."],
        ["bad", "spoolsv.exe  1428  PAGE_EXECUTE_READWRITE  50 45 00 00  PE.."],
        ["dim", "# the spooler is not supposed to host a PE. huh."],
        ["cmd", "vol -f mem.raw windows.netscan | grep 443"],
        ["hi", "TCPv4 10.0.2.15:49871 → 185.xx.xx.xx:443 ESTABLISHED spoolsv.exe"],
        ["dim", "# the spooler does not print things to the internet, friend."],
      ] },
    { id: "arp", title: "ARP spoofing lab", when: "2024", tag: "classic, still mean", sport: 40404, len: 980,
      tags: ["bettercap", "ettercap", "snort", "dai"],
      body: ["Poisoned ARP to steal plaintext logins on a flat network, then stopped the same attack with Dynamic ARP Inspection and Snort."],
      // illustrative output, edit to match your real lab notes
      log: [
        ["cmd", "bettercap -iface eth0 -eval 'arp.spoof on; net.sniff on'"],
        ["hi", "[arp.spoof] poisoning 10.0.10.23 ↔ 10.0.10.1"],
        ["bad", "[net.sniff] 10.0.10.23 POST /login  user=admin pass=••••••"],
        ["dim", "# plaintext credentials. still."],
        ["cmd", "# enable dynamic arp inspection + snort on vlan 10"],
        ["ok", "[snort] ARP spoof detected 10.0.10.66 → gw 10.0.10.1"],
        ["ok", "[dai]   invalid arp replies dropped on vlan 10"],
        ["dim", "# turns out \"trust\" is not a protocol."],
      ] },
  ],

  /* L3 — routes (skills).
     code: C connected = what i do at secureiq now · O ospf = learned on the job (datahub, dusit)
           A automation = luminet · S static = labs & projects */
  routes: [
    ["C", "sec/sd-wan", "tunnels, steering, failover", "siq0"],
    ["C", "sec/zero-trust", "ztna policies, sse", "siq0"],
    ["C", "sec/api", "postman: responses, errors, auth", "siq0"],
    ["O", "net/core", "tcp/ip, vlans, dns, dhcp, vpn, nat", "dh0"],
    ["O", "net/firewall", "fortigate rules, nat, filtering", "dh0"],
    ["O", "systems/linux", "ubuntu, rocky, fedora, windows", "dh0"],
    ["O", "systems/infra", "docker, nginx, apache, nfs, lvm", "dh0"],
    ["O", "systems/monitoring", "zabbix: triggers + dashboards", "dh0"],
    ["A", "auto/network", "ansible, python, django, git", "lum0"],
    ["A", "cloud/aws", "foundations, architecture, ops, security", "lum0"],
    ["S", "sec/vapt", "nmap, burp, metasploit, osint", "lab0"],
    ["S", "sec/forensics", "volatility 3, autopsy, wireshark", "lab0"],
    ["S", "sec/framework", "mitre att&ck", "lab0"],
  ],

  /* stickers: one per layer + one asleep in the footer. they live in the empty margin on big
     screens and tuck under each layer on smaller ones. click to make them talk (and peel them
     into the sticker book), drag them around.
     kind: "cut" = die-cut sticker, "card" = taped-in page / print (w/h = the image's pixel size)
     lines: what they say, in order. the first one shows up when you reach the layer. */
  stickers: [
    { id: "naruto", layer: 7, kind: "cut", src: "assets/stickers/naruto.webp", w: 502, h: 820, name: "the eager one",
      caption: "layer 7, extremely motivated", sfx: "ペタッ", idle: "hop",
      lines: [
        "write me something! i'll carry it down all seven layers myself.",
        "the dark panel has hand seals. snake, ram, tiger. took me forty tries.",
        "psst. every layer has a sticker like me. peel all eight.",
        "seven layers? easy. i'd do seventy.",
      ] },
    { id: "shikamaru-nap", layer: 6, kind: "cut", src: "assets/stickers/shikamaru-nap.webp", w: 860, h: 645, name: "the quiet one",
      caption: "the quiet side, as a lifestyle", sfx: "スー", idle: "doze",
      lines: [
        "nothing on fire. nobody noticing. this is the dream.",
        "quiet networks are the best networks. wake me if the tunnel fails over.",
        "the cat agrees. the cat always agrees.",
      ] },
    { id: "edward", layer: 5, kind: "cut", src: "assets/stickers/edward.webp", w: 860, h: 660, name: "the alchemist",
      caption: "syn · syn-ack · salute", sfx: "ビシッ", idle: "sway",
      lines: [
        "session established. reporting for duty at secureiq lab!",
        "equivalent exchange: one handshake in, one career out.",
        "don't call it a short session. it's still open.",
      ] },
    { id: "alphonse", layer: 4, kind: "cut", src: "assets/stickers/alphonse.webp", w: 541, h: 820, name: "the reliable one",
      caption: "encapsulation, the alchemist way", sfx: "ガシャン", idle: "breathe",
      lines: [
        "encapsulation: a payload inside a suit of armor. i know a bit about it.",
        "reliable delivery. i carry everything carefully. even the cat.",
        "every segment acked. no cats dropped.",
      ] },
    { id: "shikamaru", layer: 3, kind: "cut", src: "assets/stickers/shikamaru.webp", w: 680, h: 820, name: "the strategist",
      caption: "lowest-cost path, every time", sfx: "ジー", idle: "sway",
      lines: [
        "the shortest path wins. that's not lazy, that's ospf.",
        "what a drag… fine. type 'ip route get ztna' in the box.",
        "think twelve moves ahead, pick the cheapest one. that's routing.",
      ] },
    { id: "asta-training", layer: 2, kind: "cut", src: "assets/stickers/asta-training.webp", w: 395, h: 769, name: "the trainee",
      caption: "still filling the grimoire", sfx: "ドッ", idle: "jab",
      lines: [
        "no magic. just reps. every lit port here was earned.",
        "still training. the grimoire's got blank pages left.",
        "aws ×4, devops foundations, a degree. not stopping.",
      ] },
    { id: "asta", layer: 1, kind: "cut", src: "assets/stickers/asta.webp", w: 571, h: 820, name: "the one who never gives up",
      caption: "one button left", sfx: "ドン", idle: "pulse",
      lines: [
        "push the button! never give up on a packet!",
        "the wire's hot. the payload's ready. transmit!",
        "surpass your limits! (but please respect the mtu.)",
      ] },
    { id: "sleeping-ed", layer: 0, kind: "cut", src: "assets/stickers/sleeping-ed.webp", w: 860, h: 631, name: "end of stack",
      caption: "link idle. lights out.", sfx: "zzz", idle: "doze",
      lines: [
        "zzz… link idle…",
        "…wake me with an email…",
        "…five more minutes of keepalive…",
      ] },
  ],

  /* L2 — lldp neighbours (education, certs, places). port = which switch port lights up */
  neighbors: [
    { port: 1, id: "islington-college", cap: "E (education)", info: "BSc (Hons) computer networking & IT security · 2023 — 2026 · kamaladi, kamalpokhari, kathmandu" },
    { port: 2, id: "london-met", cap: "E (education)", info: "london metropolitan university, awarding body for the degree" },
    { port: 4, id: "secureiq-lab", cap: "R (current)", info: "cyber security research & validation trainee · jun 2026 — now" },
    { port: 5, id: "datahub", cap: "N (network)", info: "systems & network trainee · jan — jun 2026" },
    { port: 6, id: "inred-labs", cap: "S (security)", info: "offensive security intern · jul — oct 2025" },
    { port: 7, id: "dusit-princess", cap: "N (network)", info: "networking & IT support intern · aug — nov 2024" },
    { port: 12, id: "devops-foundations", cap: "C (cert)", info: "DevOps Foundations: Bridging Development and Operations · 2025" },
    { port: 24, id: "linus", cap: "Z (asleep)", info: "senior sysadmin cat. has root. uses it to sit on keyboards." },
    { port: "T1", id: "aws-foundations", cap: "T (training)", info: "AWS: cloud foundations" },
    { port: "T2", id: "aws-architecting", cap: "T (training)", info: "AWS: architecting" },
    { port: "T3", id: "aws-operations", cap: "T (training)", info: "AWS: operations" },
    { port: "T4", id: "aws-security", cap: "T (training)", info: "AWS: security" },
  ],
};
