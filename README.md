# East-West API Discovery & Telemetry — Product Documentation & Release Portal

Public architecture documentation, technical reference, and per-module release notes for the **East-West Out-of-Band API Telemetry** suite (`https://ak-arun-g.github.io`).

- **Architecture & Topology**: [https://ak-arun-g.github.io](https://ak-arun-g.github.io)
- **Module Release Notes**: [https://ak-arun-g.github.io/releases.html](https://ak-arun-g.github.io/releases.html)
- **Request Repository / Evaluation Access**: [Open an Access Request](https://github.com/ak-arun-g/ak-arun-g.github.io/issues/new?template=request-access.yml)

## Product Modules (Controlled Access)

| Module | Current Version | Target Runtime / Platform |
|---|---|---|
| [Hardened F5 logshipper agent (F5 API Discovery Agent)](https://ak-arun-g.github.io/releases.html#agent) | `v1.1.0-1.0` | Offline RPM (`x86_64` & `aarch64` — Rocky/Alma 8–9, CentOS 9, AL2/AL2023) |
| [IBM DataPower API Telemetry](https://ak-arun-g.github.io/releases.html#datapower) | `v1.1.0` | IBM DataPower Gateway 10.5 LTS / 10.6 (MPGW & WSP) |
| [Apache HTTPD Module (`mod_f5_telemetry`)](https://ak-arun-g.github.io/releases.html#httpd) | `v1.0.0` | Apache HTTPD 2.4 (`mpm_event` & `mpm_worker`) |
| [NGINX / OpenResty API Discovery](https://ak-arun-g.github.io/releases.html#openresty) | `v1.0.0` | OpenResty 1.25.3.2 & 1.21.4.3 LTS (`ngx_http_api_discovery_module`) |
| [IBM App Connect Enterprise Telemetry](https://ak-arun-g.github.io/releases.html#ibmace) | `v1.0.0` | IBM ACE v12 & v13 (`CallerCapture` & `BackendCapture` subflows) |
| [Apache Tomcat Drop-In Telemetry Filter](https://ak-arun-g.github.io/releases.html#tomcat) | `v4.0.0` | Apache Tomcat 10.1+ & 11.0 (Jakarta Servlet 6, JDK 17 & 21) |
| [eBPF Multi-Runtime Sensor (`f5-ebpf-sensor`)](https://ak-arun-g.github.io/releases.html#ebpf) | `v0.1.0` | Linux 5.8+ with BTF (`x86_64` & `aarch64`) and Kubernetes (Helm DaemonSet) |

## Notice

Proprietary software — all rights reserved. Source code repositories and binary packages are restricted to authorized customers and evaluation partners. Independent engineering product; not affiliated with or endorsed by F5, Inc., IBM, Oracle, the Apache Software Foundation, OpenResty, or Fluent Bit.
