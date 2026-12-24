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
      points: ["validate sd-wan tunnels, traffic steering and failover", "test ztna policies: right users in, wrong ones out, every case written up", "api testing in postman: responses, errors, auth"] },
    { org: "datahub", role: "systems & network trainee", start: "2026-01", end: "2026-06",
      points: ["mapped the data centre + dr site, physical and logical", "fortigate rules & nat, zabbix alerting, nfs / lvm", "built a hardened multi-server virtual lab"] },
    { org: "inred labs", role: "offensive security intern", start: "2025-07", end: "2025-10",
      points: ["practised the full vapt cycle: recon → exploitation → report", "wrote up findings with risk ratings and fixes", "osint, google dorking, dns enumeration"] },
    { org: "dusit princess nepal", role: "networking & it support intern", start: "2024-08", end: "2024-11",
      points: ["vlans and segmentation on a live hotel network", "l1 / l2 troubleshooting, packet tracer dry-runs"] },
  ],

  /* L4 — projects are not here: each one is a file in content/projects, see README */

  /* L3 — routes (skills).
     code: C connected = what i do at secureiq now · O ospf = learned on the job (datahub, dusit)
           A automation = luminet · S static = labs & projects */
  routes: [
    ["C", "sec/sd-wan", "tunnels, steering, failover", "siq0"],
    ["C", "sec/zero-trust", "ztna policies, sse", "siq0"],
    ["C", "sec/api", "postman: responses, errors, auth", "siq0"],
    ["O", "net/core", "tcp/ip, vlans, subnets, segmentation", "dh0"],
    ["O", "net/firewall", "fortigate rules, nat, filtering", "dh0"],
    ["O", "systems/linux", "ubuntu, rocky, fedora, windows", "dh0"],
    ["O", "systems/infra", "virtualbox, nfs, lvm, hardening", "dh0"],
    ["O", "systems/monitoring", "zabbix: triggers + dashboards", "dh0"],
    ["A", "auto/network", "ansible, python, django, git", "lum0"],
    ["S", "cloud/aws", "training: foundations, architecture, ops, security", "lab0"],
    ["S", "sec/vapt", "nmap, burp, metasploit, mitre att&ck", "lab0"],
    ["S", "sec/forensics", "volatility 3, autopsy, wireshark", "lab0"],
    ["S", "net/services", "dns, dhcp, vpn", "lab0"],
    ["S", "systems/web", "docker, nginx, apache", "lab0"],
  ],

  /* stickers: one per layer + one asleep in the footer. each has its own spot on the page
     (see SPOT in js/stickers.js). hover or tap to make them talk, drag to peel them off.
     kind: "cut" = die-cut sticker, "card" = taped-in page / print (w/h = the image's pixel size)
     lines: what they say, in order. short is better. the first one shows on hover. */
  stickers: [
    { id: "naruto", layer: 7, kind: "cut", src: "assets/stickers/naruto.webp", w: 502, h: 820, name: "the eager one",
      sfx: "ペタッ", idle: "hop",
      lines: [
        "write me something!",
        "psst. every layer hides a sticker. peel all eight.",
      ] },
    { id: "shikamaru-nap", layer: 6, kind: "cut", src: "assets/stickers/shikamaru-nap.webp", w: 860, h: 645, name: "the quiet one",
      sfx: "スー", idle: "doze",
      lines: [
        "nothing on fire. nobody noticing. this is the dream.",
        "wake me if the tunnel fails over.",
      ] },
    { id: "edward", layer: 5, kind: "cut", src: "assets/stickers/edward.webp", w: 860, h: 660, name: "the alchemist",
      sfx: "ビシッ", idle: "sway",
      lines: [
        "session established. reporting for duty!",
        "don't call it a short session. it's still open.",
      ] },
    { id: "alphonse", layer: 4, kind: "cut", src: "assets/stickers/alphonse.webp", w: 541, h: 820, name: "the reliable one",
      sfx: "ガシャン", idle: "breathe",
      lines: [
        "a payload inside a suit of armor. i know a bit about it.",
        "reliable delivery. even the cat.",
      ] },
    { id: "shikamaru", layer: 3, kind: "cut", src: "assets/stickers/shikamaru.webp", w: 680, h: 820, name: "the strategist",
      sfx: "ジー", idle: "sway",
      lines: [
        "the shortest path wins. that's not lazy, that's ospf.",
        "what a drag… fine. try 'ztna' in the box.",
      ] },
    { id: "asta-training", layer: 2, kind: "cut", src: "assets/stickers/asta-training.webp", w: 395, h: 769, name: "the trainee",
      sfx: "ドッ", idle: "jab",
      lines: [
        "no magic. just reps.",
        "again. from the top.",
      ] },
    { id: "asta", layer: 1, kind: "cut", src: "assets/stickers/asta.webp", w: 571, h: 820, name: "the one who never gives up",
      sfx: "ドン", idle: "pulse",
      lines: [
        "push the button!",
        "surpass your limits! (but please respect the mtu.)",
      ] },
    { id: "sleeping-ed", layer: 0, kind: "cut", src: "assets/stickers/sleeping-ed.webp", w: 860, h: 631, name: "end of stack",
      sfx: "zzz", idle: "doze",
      lines: [
        "zzz… link idle…",
        "…wake me with an email…",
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
