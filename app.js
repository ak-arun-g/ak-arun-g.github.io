// East-West API Telemetry — Interactive Topology, Theme & Controls
(() => {
  const NODES = {
    overview: {
      eyebrow: 'End-to-End Data Path · 7 Proprietary Modules',
      title: 'Out-of-Band API Discovery Pipeline',
      desc: 'Five runtime connectors and a host-level eBPF sensor capture HTTP/API transactions off the critical request path, emit 13-field JSON-lines records with redacted credentials, and hand off I/O to background threads or fire-and-forget channels. The Hardened F5 logshipper agent (F5 API Discovery Agent) tails local or shared NFS segments (or receives async HTTP batches) and forwards records over mutual TLS to F5 Distributed Cloud Customer Edge (CE).',
      mechanism: 'In-process runtime hooks (GatewayScript, C filters, Java subflows, Jakarta SCI) or host-level eBPF probes',
      isolation: 'Zero request-thread blocking I/O; bounded queues drop telemetry before impacting clients',
      transport: 'Local JSONL / Atomic NFS *.seg.json / Async HTTP -> HTTPS mTLS -> F5 XC CE',
      releaseUrl: 'releases.html',
      releaseLabel: 'All Module Release Notes',
      repoUrl: 'https://github.com/ak-arun-g/ak-arun-g.github.io/issues/new?template=request-access.yml',
      repoLabel: 'Request Repository Access',
      lanes: ['file', 'async'],
      codeTitle: 'Production deployment workflow (RPM shipper + runtime connector)',
      code: `# 1. Install the signed/verified Hardened F5 logshipper agent RPM on collector or host
sudo dnf install -y ./f5-api-discovery-agent-1.1.0-1.0.el9.x86_64.rpm
sudo systemctl enable --now f5-api-discovery-agent

# 2. Configure mTLS certificates & CE token in /etc/f5-api-discovery-agent/agent.env
# 3. Enable your runtime connector (DataPower, HTTPD, OpenResty, IBM ACE, or Tomcat)
#    or the eBPF sensor for runtimes without one (Linux hosts & Kubernetes)`
    },
    datapower: {
      eyebrow: 'Stage 1 Producer · IBM DataPower Gateway · Latest: v1.1.0',
      title: 'IBM DataPower API Telemetry',
      desc: 'Captures JSON, XML, SOAP 1.1, and SOAP 1.2 API transactions on IBM DataPower Gateway (10.5 LTS / 10.6 MPGW & WSP) using built-in GatewayScript actions writing to NULL outputs—no sidecar or appliance agent.',
      mechanism: 'telemetry_request.js & telemetry_response.js on MPGW / WSP rules (NULL output)',
      isolation: 'Fire-and-forget results-async + 3s scheduled healthcheck gate (auto OFF/ON)',
      transport: 'async mode (results-async -> HTTP input) or file mode (log target -> tail)',
      releaseUrl: 'releases.html#datapower',
      releaseLabel: 'DataPower v1.1.0 Release Notes',
      repoUrl: 'https://github.com/ak-arun-g/east-west-datapower-public',
      repoLabel: 'Authorized Repo ↗',
      lanes: ['file', 'async'],
      codeTitle: 'DataPower MPGW / WSP runtime deployment',
      code: `# Shipped artifacts (installed to DataPower local:/// — no sidecar or agent)
local:///telemetry_request.js       # request capture action -> output NULL
local:///telemetry_response.js      # 13-field record builder -> results-async / log target
local:///telemetry_healthcheck.js   # 3s scheduled rule -> auto circuit-breaker ON/OFF`
    },
    httpd: {
      eyebrow: 'Stage 1 Producer · Apache HTTPD 2.4 · Latest: v1.0.0',
      title: 'Apache HTTPD Module (mod_f5_telemetry)',
      desc: 'Native C module for Apache HTTPD 2.4 (mpm_event / mpm_worker) that copies request/response bytes transparently through input/output filters while preserving sendfile for static files.',
      mechanism: 'Pass-through input/output C filters + bounded per-child memory budget arena',
      isolation: 'Non-blocking trylock enqueue to per-child exporter thread; oversize bodies rejected cleanly',
      transport: 'nfs mode (atomic rename -> *.seg.json) or direct mode (batched HTTPS JSON POST)',
      releaseUrl: 'releases.html#httpd',
      releaseLabel: 'HTTPD v1.0.0 Release Notes',
      repoUrl: 'https://github.com/ak-arun-g/east-west-apachehttpd-public',
      repoLabel: 'Authorized Repo ↗',
      lanes: ['file', 'async'],
      codeTitle: 'Apache HTTPD module configuration snippet',
      code: `LoadModule f5_telemetry_module modules/mod_f5_telemetry.so

TelemetryEnabled On
TelemetryExportMode nfs
TelemetryNfsMountPath /var/telemetry/nfs
TelemetryChildMemoryBudgetBytes 67108864
# Verify configuration and check per-child counters at /f5-telemetry-status
apachectl configtest`
    },
    openresty: {
      eyebrow: 'Stage 1 Producer · NGINX / OpenResty · Latest: v1.0.0',
      title: 'NGINX / OpenResty API Discovery',
      desc: 'Dynamic C module integration (ngx_http_api_discovery_module) for OpenResty (1.25.3.2 & 1.21.4.3 LTS) that hooks into header_filter and body_filter chains and dispatches a non-blocking internal subrequest on the final buffer.',
      mechanism: 'ngx_http_api_discovery_module C filter chain + internal /send_log_F5 subrequest',
      isolation: 'Gated p50 overhead <= 3.0ms (no body) / <= 10.0ms (5KB body); 0 client errors on sink failure',
      transport: 'Async subrequest -> log-sink (/var/log/telemetry/telemetry.log) -> Agent tail',
      releaseUrl: 'releases.html#openresty',
      releaseLabel: 'OpenResty v1.0.0 Release Notes',
      repoUrl: 'https://github.com/ak-arun-g/east-west-nginx-openresty-public',
      repoLabel: 'Authorized Repo ↗',
      lanes: ['file', 'async'],
      codeTitle: 'OpenResty dynamic module configuration',
      code: `load_module modules/ngx_http_api_discovery_module.so;

http {
    api_discovery on;
    api_discovery_max_body_size 5120;

    location = /send_log_F5 {
        internal;
        proxy_read_timeout 2s;
        proxy_pass http://127.0.0.1:9091/telemetry;
    }
}`
    },
    ibmace: {
      eyebrow: 'Stage 1 Producer · IBM ACE v12 / v13 · Latest: v1.0.0',
      title: 'IBM App Connect Enterprise Telemetry (ace-f5-oob-telemetry)',
      desc: 'Out-of-band HTTP telemetry subflows (CallerCapture & BackendCapture) for IBM ACE v12/v13 message flows—capturing REST/JSON, XML/SOAP, fan-out, and retries with no daemon installed on the ACE host.',
      mechanism: '4-gate pipeline: Eligibility/Sampling -> Size/Base64 -> Lock-free CAS Queue -> Async Thread',
      isolation: 'ACE worker threads never perform I/O or contended locks; write p99 <= 10ms under 503 faults',
      transport: 'Direct mode (append telemetry.log) or Multi-server NFS mode (*.seg.json)',
      releaseUrl: 'releases.html#ibmace',
      releaseLabel: 'IBM ACE v1.0.0 Release Notes',
      repoUrl: 'https://github.com/ak-arun-g/east-west-ibmace-public',
      repoLabel: 'Authorized Repo ↗',
      lanes: ['file'],
      codeTitle: 'IBM ACE v12/v13 integration architecture',
      code: `# Attach non-blocking subflows to message flow nodes (no business-logic edits):
HTTPInput  ──► CallerCapture.subflow  (optional ingress capture)
HTTPRequest ─► BackendCapture.subflow (east-west upstream capture)

# 4 protection gates enforce write p99 <= 10ms -> background writer -> *.seg.json`
    },
    tomcat: {
      eyebrow: 'Stage 1 Producer · Apache Tomcat 10.1+ / 11.0 · Latest: v4.0.0',
      title: 'Apache Tomcat Drop-In Telemetry Filter',
      desc: 'Jakarta Servlet 6 drop-in telemetry JAR (telemetry-filter.jar). Copy one JAR into $CATALINA_HOME/lib—auto-registered via ServletContainerInitializer without web.xml or application changes.',
      mechanism: 'ServletContainerInitializer auto-filter + lock-free bounded in-memory queue',
      isolation: 'Background writer threads absorb slow disk/NFS/HTTPS; drops are counted, client max RTT gated',
      transport: '5 output modes: file, nfs, http/https (mTLS micro-batch), both, and https-fallback',
      releaseUrl: 'releases.html#tomcat',
      releaseLabel: 'Tomcat v4.0.0 Release Notes',
      repoUrl: 'https://github.com/ak-arun-g/east-west-apachetomcat-public',
      repoLabel: 'Authorized Repo ↗',
      lanes: ['file', 'async'],
      codeTitle: 'Zero-touch Tomcat 10.1+ / 11.0 installation',
      code: `cp telemetry-filter.jar "$CATALINA_HOME/lib/"
sudo install -D -m 0644 telemetry.properties /etc/telemetry/telemetry.properties
echo 'JAVA_OPTS="$JAVA_OPTS -Dtelemetry.config=/etc/telemetry/telemetry.properties"' \\
  >> "$CATALINA_BASE/bin/setenv.sh"
sudo systemctl restart tomcat`
    },
    ebpf: {
      eyebrow: 'Stage 1 Producer · Linux Hosts & Kubernetes · Latest: v0.1.0',
      title: 'eBPF Multi-Runtime Sensor (f5-ebpf-sensor)',
      desc: 'One sensor per Linux host, or one DaemonSet pod per Kubernetes node, that records HTTP/1.x and HTTP/2 exchanges (TLS plaintext and bodies, inbound and outbound) from web servers, Go, Node.js, Python and JVMs (HotSpot, IBM J9 / OpenJ9) without changing, reconfiguring or restarting the applications. It covers runtimes with no native connector and automatically skips processes that already run one.',
      mechanism: 'eBPF socket tracepoints + TLS uprobes (OpenSSL/BoringSSL, IBM GSKit, Oracle NZ, Go) + Java agent attached at runtime (JSSE, IBMJSSE2)',
      isolation: 'Probes copy into a bounded 16 MiB ring buffer; a full buffer drops counted telemetry, never traffic. Observed applications are never restarted',
      transport: 'file (telemetry.log) / nfs (*.seg.json) / direct (HTTPS mTLS batches) -> Agent -> CE',
      releaseUrl: 'releases.html#ebpf',
      releaseLabel: 'eBPF Sensor v0.1.0 Release Notes',
      repoUrl: 'https://github.com/ak-arun-g/east-west-ebpf-multiagent',
      repoLabel: 'Authorized Repo ↗',
      lanes: ['file', 'async'],
      codeTitle: 'Linux host (RPM) and Kubernetes (Helm) deployment',
      code: `# Linux host: RPM + hardened systemd unit (x86_64 & aarch64)
sudo dnf install -y ./f5-ebpf-sensor-0.1.0-1.el9.x86_64.rpm
sudo f5-ebpf-sensor discover     # dry run: processes, TLS libraries, JVMs
sudo systemctl enable --now f5-ebpf-sensor

# Kubernetes: one DaemonSet pod per node
helm install f5-ebpf-sensor deploy/helm/f5-ebpf-sensor -n f5-telemetry \\
  --set shipper.ceHost=<CE_HOST> --set shipper.existingSecret=ce-shipper`
    },
    agent: {
      eyebrow: 'Stage 2 Shipper Hub · Latest: v1.1.0-1.0',
      title: 'Hardened F5 logshipper agent (F5 API Discovery Agent)',
      desc: 'Hardened F5 logshipper agent (F5 API Discovery Agent): an offline-installable RPM logshipper with GPG/SHA-256 package verification and a hardened systemd service unit that ships 13-field telemetry records from any runtime producer to F5 Distributed Cloud CE.',
      mechanism: 'JSON-lines tail / HTTP pipeline + header redaction & 13-field CE formatter',
      isolation: 'Runs out-of-band on dedicated collector/NFS host or isolated systemd cgroup slice',
      transport: 'POST https://<CE_HOST>:<CE_PORT>/logs/third_party_application/access (mTLS + API token)',
      releaseUrl: 'releases.html#agent',
      releaseLabel: 'Agent v1.1.0 Release Notes',
      repoUrl: 'https://github.com/ak-arun-g/f5-api-discovery-agent',
      repoLabel: 'Authorized Repo ↗',
      lanes: ['file', 'async'],
      codeTitle: 'Install & operate the Hardened F5 logshipper agent RPM',
      code: `# Supported: Rocky/Alma 8 & 9, CentOS Stream 9, Amazon Linux 2 & 2023 (x86_64 & aarch64)
sudo dnf install -y ./f5-api-discovery-agent-1.1.0-1.0.el9.x86_64.rpm

# Configure mTLS certs & x-volterra-apisec-auth-token in /etc/f5-api-discovery-agent/
sudo systemctl enable --now f5-api-discovery-agent
sudo systemctl status f5-api-discovery-agent`
    }
  };

  // Theme Toggle (shared across index.html and releases.html)
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  let savedTheme = null;
  try { savedTheme = localStorage.getItem('ew-color-mode'); } catch (e) {}
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
  }

  if (!savedTheme && window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
      let stored = null;
      try { stored = localStorage.getItem('ew-color-mode'); } catch (err) {}
      if (stored) return;
      root.setAttribute('data-theme', e.matches ? 'light' : 'dark');
      syncThemeButton();
    });
  }

  function isLightActive() {
    return root.getAttribute('data-theme') === 'light';
  }

  function syncThemeButton() {
    if (!themeBtn) return;
    const light = isLightActive();
    themeBtn.setAttribute('aria-label', light ? 'Switch to dark grey theme' : 'Switch to light grey theme');
    themeBtn.title = light ? 'Switch to dark grey theme' : 'Switch to light grey theme';
    themeBtn.innerHTML = light
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  }

  if (themeBtn) {
    syncThemeButton();
    themeBtn.addEventListener('click', () => {
      const next = isLightActive() ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('ew-color-mode', next); } catch (e) {}
      syncThemeButton();
    });
  }

  // Mobile navigation
  const menuBtn = document.getElementById('menu-toggle');
  const primaryNav = document.getElementById('primary-nav');
  if (menuBtn && primaryNav) {
    const setMenu = (open) => {
      primaryNav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    };
    menuBtn.addEventListener('click', () => setMenu(!primaryNav.classList.contains('is-open')));
    primaryNav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  // Release page: scroll-spy, filter, back-to-top, deep-link expansion
  const toc = document.getElementById('release-toc');
  if (toc) {
    const modules = Array.from(document.querySelectorAll('.release-module'));
    const links = Array.from(toc.querySelectorAll('a'));
    const setActive = (id) => links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id));

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
      }, { rootMargin: '-80px 0px -60% 0px' });
      modules.forEach((m) => io.observe(m));
    }

    const filter = document.getElementById('release-filter');
    const empty = document.getElementById('filter-empty');
    if (filter) {
      filter.addEventListener('input', () => {
        const q = filter.value.trim().toLowerCase();
        let shown = 0;
        modules.forEach((m) => {
          const hit = !q || m.textContent.toLowerCase().includes(q);
          m.hidden = !hit;
          if (hit) shown++;
          const li = toc.querySelector('a[href="#' + m.id + '"]');
          if (li) li.parentElement.hidden = !hit;
        });
        if (empty) empty.hidden = shown !== 0;
      });
    }

  }

  // Back to top (all pages)
  const topBtn = document.getElementById('to-top');
  if (topBtn) {
    window.addEventListener('scroll', () => { topBtn.hidden = window.scrollY < 600; }, { passive: true });
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0 }));
  }

  // Main page: highlight current section in the header nav
  const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  if (navAnchors.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          navAnchors.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
        }
      });
    }, { rootMargin: '-80px 0px -60% 0px' });
    navAnchors.forEach((a) => {
      const sec = document.getElementById(a.getAttribute('href').slice(1));
      if (sec) spy.observe(sec);
    });
  }

  // Copy to Clipboard
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.getAttribute('data-copy-target');
      const target = document.getElementById(targetId);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        const original = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => {
          btn.textContent = original;
        }, 1500);
      } catch {
        btn.textContent = 'Ctrl+C';
      }
    });
  });

  // Interactive Architecture Flow Selection (only runs on index.html where #arch-diagram exists)
  const diagram = document.getElementById('arch-diagram');
  if (!diagram) return;

  const inspector = document.getElementById('arch-inspector');
  const resetBtn = document.getElementById('arch-overview-btn');
  const nodeButtons = Array.from(document.querySelectorAll('[data-node-id]'));
  const laneFile = document.getElementById('lane-file');
  const laneAsync = document.getElementById('lane-async');
  const connStage1 = document.getElementById('conn-stage-1');
  const connStage2 = document.getElementById('conn-stage-2');

  const els = {
    eyebrow: document.getElementById('insp-eyebrow'),
    title: document.getElementById('insp-title'),
    desc: document.getElementById('insp-desc'),
    mechanism: document.getElementById('insp-mechanism'),
    isolation: document.getElementById('insp-isolation'),
    transport: document.getElementById('insp-transport'),
    releaseLink: document.getElementById('insp-release-link'),
    repoLink: document.getElementById('insp-repo-link'),
    codeTitle: document.getElementById('insp-code-title'),
    code: document.getElementById('insp-code')
  };

  function updateInspectorContent(info) {
    if (els.eyebrow) els.eyebrow.textContent = info.eyebrow;
    if (els.title) els.title.textContent = info.title;
    if (els.desc) els.desc.textContent = info.desc;
    if (els.mechanism) els.mechanism.textContent = info.mechanism;
    if (els.isolation) els.isolation.textContent = info.isolation;
    if (els.transport) els.transport.textContent = info.transport;
    if (els.releaseLink) {
      els.releaseLink.href = info.releaseUrl;
      els.releaseLink.textContent = info.releaseLabel + ' →';
    }
    if (els.repoLink) {
      els.repoLink.href = info.repoUrl;
      els.repoLink.textContent = info.repoLabel;
    }
    if (els.codeTitle) els.codeTitle.textContent = info.codeTitle;
    if (els.code) els.code.textContent = info.code;
  }

  function selectNode(nodeId, animate = true) {
    const info = NODES[nodeId] || NODES.overview;
    const isOverview = nodeId === 'overview';

    diagram.setAttribute('data-focused', isOverview ? 'false' : 'true');
    if (resetBtn) {
      resetBtn.setAttribute('aria-pressed', isOverview ? 'true' : 'false');
    }

    nodeButtons.forEach((btn) => {
      const id = btn.getAttribute('data-node-id');
      const selected = !isOverview && id === nodeId;
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
      const connected =
        !isOverview &&
        ((nodeId !== 'agent' && id === 'agent') || (nodeId === 'agent' && id !== 'agent'));
      btn.classList.toggle('is-connected', connected);
    });

    if (laneFile && laneAsync) {
      const fileOn = info.lanes.includes('file');
      const asyncOn = info.lanes.includes('async');
      laneFile.classList.toggle('is-active', !isOverview && fileOn);
      laneFile.classList.toggle('is-dimmed', !isOverview && !fileOn);
      laneAsync.classList.toggle('is-active', !isOverview && asyncOn);
      laneAsync.classList.toggle('is-dimmed', !isOverview && !asyncOn);
    }

    if (connStage1) connStage1.classList.toggle('is-highlighted', !isOverview);
    if (connStage2) connStage2.classList.toggle('is-highlighted', !isOverview);

    if (animate && inspector) {
      inspector.classList.add('is-switching');
      setTimeout(() => {
        updateInspectorContent(info);
        inspector.classList.remove('is-switching');
      }, 90);
    } else {
      updateInspectorContent(info);
    }
  }

  nodeButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-node-id');
      const currentlySelected = btn.getAttribute('aria-selected') === 'true';
      selectNode(currentlySelected ? 'overview' : id, true);
    });

    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = nodeButtons[(idx + 1) % nodeButtons.length];
        next.focus();
        selectNode(next.getAttribute('data-node-id'), true);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = nodeButtons[(idx - 1 + nodeButtons.length) % nodeButtons.length];
        prev.focus();
        selectNode(prev.getAttribute('data-node-id'), true);
      }
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => selectNode('overview', true));
  }

  selectNode('overview', false);
})();
