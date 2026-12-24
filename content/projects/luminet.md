title: Luminet
order: 1
when: 2025 – 2026
kind: final year project
color: cyan
summary: One web GUI that configures Cisco, Arista and MikroTik through Ansible, with roles, an audit log and one-click rollback.
tools: django, ansible, python, git, cisco, arista, mikrotik
image: /assets/projects/luminet.jpg
repo:
demo:
published: yes

## The problem

Cisco, Arista and MikroTik all want the same VLAN typed in three different ways. Luminet puts one web page in front of all three, so a change is made once and comes out right on each.

## How it fits together

```flow
browser | one web GUI
django | roles, jobs, audit log
ansible | one task, three syntaxes
cisco + arista + mikrotik | the switches
git | encrypted config backups
```

## What it does

- Creates and manages VLANs
- Configures ports
- Discovers each device's interfaces on its own
- Backs up the running configuration, encrypted, into Git
- Rolls back to a stable configuration with one click

## Keeping it safe

One login here can change every switch, so:

- **Three roles.** Admin, Operator and Viewer. Not everyone who can look can push.
- **An audit log.** Every change is a job, and every job is tracked, so "who did that?" has an answer.
- **Encrypted backups.** Configurations hold secrets. They are not stored as plain text.
- **A way back.** Every version is in Git, which is what makes the rollback one click.

## One change, start to finish

```capture
$ ansible-playbook -i inventory/ vlan-push.yml --limit switches
# PLAY [switches] ********************************
  TASK [gather vendor facts] ............... ok
* TASK [cisco_ios : create vlan 42] ........ changed
* TASK [arista_eos : create vlan 42] ....... changed
* TASK [mikrotik : create vlan 42] ......... changed
  TASK [audit : write job record] .......... ok
# PLAY RECAP *************************************
+ cisco-sw-01   ok=3 changed=1 failed=0 skipped=2
+ arista-sw-01  ok=3 changed=1 failed=0 skipped=2
+ mkt-edge-01   ok=3 changed=1 failed=0 skipped=2
# 3 vendors. 1 vlan. nothing typed by hand.
```

<!-- krish: this page gets much stronger with things only you have. add any of these, then run the build:
     ## What it looks like    (![the vlan page](/assets/projects/luminet-vlan.png) and so on)
     ## What broke           (one real problem and how you fixed it)
     ## Tested on            (device models, os versions, real or virtual)
     ## What I would do next -->
