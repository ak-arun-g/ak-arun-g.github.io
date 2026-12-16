// East-West API Telemetry — Interactive Topology & Controls
(() => {
  const NODES = {
    overview: {
      eyebrow: 'End-to-End Data Path · All 6 Repositories',
      title: 'Out-of-Band API Discovery Pipeline',
      desc: 'Five runtime connectors capture HTTP/API transactions off the critical request path, emit 13-field JSON-lines records with redacted credentials, and hand off I/O to background threads or fire-and-forget channels. The Hardened F5 logshipper agent (F5 API Discovery Agent) tails local or shared NFS segments (or receives async HTTP batches) and forwards records over mutual TLS to F5 Distributed Cloud Customer Edge (CE).',
      mechanism: 'In-process runtime hooks (GatewayScript, C filters, Java subflows, Jakarta SCI)',
      isolation: 'Zero request-thread blocking I/O; bounded queues drop telemetry before impacting clients',
      transport: 'Local JSONL / Atomic NFS *.seg.json / Async HTTP -> HTTPS mTLS -> F5 XC CE',
      repoUrl: 'https://github.com/ak-arun-g/f5-api-discovery-agent',
      repoLabel: 'f5-api-discovery-agent repository',
      commitsUrl: 'https://github.com/ak-arun-g?tab=repositories',
      lanes: ['file', 'async'],
      codeTitle: 'Build & verify the Hardened F5 logshipper agent RPM',
      code: `git clone https://github.com/ak-arun-g/f5-api-discovery-agent.git
cd f5-api-discovery-agent
make rpm         # builds dist/f5-api-discovery-agent.rpm (EL8/9, AL2/2023, x86_64/aarch64)
make e2e         # sample 13-field segments -> agent -> mock F5 CE verification`
    },
    datapower: {
      eyebrow: 'Stage 1 Producer · IBM DataPower Gateway (v1.1.0)',
      title: 'east-west-datapower-public',
      desc: 'Captures JSON, XML, SOAP 1.1, and SOAP 1.2 API transactions on IBM DataPower Gateway (10.5 LTS / 10.6 MPGW & WSP) using built-in GatewayScript actions writing to NULL outputs—no sidecar or appliance agent.',
      mechanism: 'telemetry_request.js & telemetry_response.js on MPGW / WSP rules (NULL output)',
      isolation: 'Fire-and-forget results-async + 3s scheduled healthcheck gate (auto OFF/ON)',
      transport: 'async mode (results-async -> HTTP input) or file mode (log target -> tail)',
      repoUrl: 'https://github.com/ak-arun-g/east-west-datapower-public',
      repoLabel: 'east-west-datapower-public',
      commitsUrl: 'https://github.com/ak-arun-g/east-west-datapower-public/commits?author=ak-arun-g',
      lanes: ['file', 'async'],
      codeTitle: 'DataPower lab quick start',
      code: `git clone https://github.com/ak-arun-g/east-west-datapower-public.git
cd east-west-datapower-public
make up                # start DataPower + shipper + CE stand-in (async mode)
make test              # run MPGW + WSP functional & resilience suites
make config MODE=file  # switch to file delivery (~3s, no restart)`
    },
    httpd: {
      eyebrow: 'Stage 1 Producer · Apache HTTPD 2.4 (v1.0.0)',
      title: 'east-west-apachehttpd-public (mod_f5_telemetry)',
      desc: 'Native C module for Apache HTTPD 2.4 (mpm_event / mpm_worker) that copies request/response bytes transparently through input/output filters while preserving sendfile for static files.',
      mechanism: 'Pass-through input/output C filters + bounded per-child memory budget arena',
      isolation: 'Non-blocking trylock enqueue to per-child exporter thread; oversize bodies rejected cleanly',
      transport: 'nfs mode (atomic rename -> *.seg.json) or direct mode (batched HTTPS JSON POST)',
      repoUrl: 'https://github.com/ak-arun-g/east-west-apachehttpd-public',
      repoLabel: 'east-west-apachehttpd-public',
      commitsUrl: 'https://github.com/ak-arun-g/east-west-apachehttpd-public/commits?author=ak-arun-g',
      lanes: ['file', 'async'],
      codeTitle: 'Apache HTTPD module quick start',
      code: `git clone https://github.com/ak-arun-g/east-west-apachehttpd-public.git
cd east-west-apachehttpd-public
make test        # unit tests + failure matrix (NFS stall, collector outage, queue pressure)
make e2e-docker  # Docker lab: Apache HTTPD + shipper + mock CE`
    },
    openresty: {
      eyebrow: 'Stage 1 Producer · NGINX / OpenResty',
      title: 'east-west-nginx-openresty-public',
      desc: 'Dynamic C module integration (ngx_http_api_discovery_module) for OpenResty that hooks into header_filter and body_filter chains and dispatches a non-blocking internal subrequest on the final buffer.',
      mechanism: 'ngx_http_api_discovery_module C filter chain + internal /send_log_F5 subrequest',
      isolation: 'CI-gated p50 overhead <= 3.0ms (no body) / <= 10.0ms (5KB body); 0 client errors on sink failure',
      transport: 'Async subrequest -> log-sink (/var/log/telemetry/telemetry.log) -> Agent tail',
      repoUrl: 'https://github.com/ak-arun-g/east-west-nginx-openresty-public',
      repoLabel: 'east-west-nginx-openresty-public',
      commitsUrl: 'https://github.com/ak-arun-g/east-west-nginx-openresty-public/commits?author=ak-arun-g',
      lanes: ['file', 'async'],
      codeTitle: 'OpenResty integration quick start',
      code: `git clone https://github.com/ak-arun-g/east-west-nginx-openresty-public.git
cd east-west-nginx-openresty-public
make build && make up
make check       # e2e + 13-field schema validation + fault resilience suite
make bench       # verify latency & fault-injection performance gates`
    },
    ibmace: {
      eyebrow: 'Stage 1 Producer · IBM App Connect Enterprise v12/v13',
      title: 'east-west-ibmace-public (ace-f5-oob-telemetry)',
      desc: 'Out-of-band HTTP telemetry subflows (CallerCapture & BackendCapture) for IBM ACE v12/v13 message flows—capturing REST/JSON, XML/SOAP, fan-out, and retries with no daemon installed on the ACE host.',
      mechanism: '4-gate pipeline: Eligibility/Sampling -> Size/Base64 -> Lock-free CAS Queue -> Async Thread',
      isolation: 'ACE worker threads never perform I/O or contended locks; write p99 <= 10ms under 503 faults',
      transport: 'Direct mode (append telemetry.log) or Multi-server NFS mode (*.seg.json)',
      repoUrl: 'https://github.com/ak-arun-g/east-west-ibmace-public',
      repoLabel: 'east-west-ibmace-public',
      commitsUrl: 'https://github.com/ak-arun-g/east-west-ibmace-public/commits?author=ak-arun-g',
      lanes: ['file'],
      codeTitle: 'IBM ACE telemetry quick start',
      code: `git clone https://github.com/ak-arun-g/east-west-ibmace-public.git
cd east-west-ibmace-public
make doctor      # check Docker & Python 3.9+ prerequisites
make test        # run 14-test integration suite
make bench       # verify write p99 <= 10ms non-blocking guarantee`
    },
    tomcat: {
      eyebrow: 'Stage 1 Producer · Apache Tomcat 10.1+ / 11.0',
      title: 'east-west-apachetomcat-public',
      desc: 'Jakarta Servlet 6 drop-in telemetry JAR. Copy telemetry-filter.jar into $CATALINA_HOME/lib—auto-registered via ServletContainerInitializer without web.xml or application changes.',
      mechanism: 'ServletContainerInitializer auto-filter + lock-free bounded in-memory queue',
      isolation: 'Background writer threads absorb slow disk/NFS/HTTPS; drops are counted, client max RTT gated',
      transport: '5 output modes: file, nfs, http/https (mTLS micro-batch), both, and https-fallback',
      repoUrl: 'https://github.com/ak-arun-g/east-west-apachetomcat-public',
      repoLabel: 'east-west-apachetomcat-public',
      commitsUrl: 'https://github.com/ak-arun-g/east-west-apachetomcat-public/commits?author=ak-arun-g',
      lanes: ['file', 'async'],
      codeTitle: 'Apache Tomcat filter quick start',
      code: `git clone https://github.com/ak-arun-g/east-west-apachetomcat-public.git
cd east-west-apachetomcat-public
make build       # compile + 26 JUnit 5 tests -> build-out/telemetry-filter.jar
make check       # 20 live API-protocol checks + 2-node shared-volume verification
make matrix      # test across Tomcat 10.1 (JDK 17/21) & Tomcat 11.0 (JDK 21)`
    },
    agent: {
      eyebrow: 'Stage 2 Shipper Hub · Hardened F5 logshipper agent',
      title: 'f5-api-discovery-agent (F5 API Discovery Agent)',
      desc: 'Hardened F5 logshipper agent (F5 API Discovery Agent): an offline-installable RPM logshipper with GPG/SHA-256 package verification and a hardened systemd service unit that ships 13-field telemetry records from any runtime producer to F5 Distributed Cloud CE.',
      mechanism: 'JSON-lines tail / HTTP pipeline + header redaction & 13-field CE formatter',
      isolation: 'Runs out-of-band on dedicated collector/NFS host or isolated systemd cgroup slice',
      transport: 'POST https://<CE_HOST>:<CE_PORT>/logs/third_party_application/access (mTLS + API token)',
      repoUrl: 'https://github.com/ak-arun-g/f5-api-discovery-agent',
      repoLabel: 'f5-api-discovery-agent',
      commitsUrl: 'https://github.com/ak-arun-g/f5-api-discovery-agent/commits?author=ak-arun-g',
      lanes: ['file', 'async'],
      codeTitle: 'Build & test multi-distro shipper RPMs',
      code: `git clone https://github.com/ak-arun-g/f5-api-discovery-agent.git
cd f5-api-discovery-agent
make rpm DISTRO=rocky9 ARCH=x86_64   # also alma8/9, rocky8, centos9, al2, al2023, aarch64
make rpm-all                         # build full distro x arch matrix into dist/
make test                            # lint + Docker E2E + clean-container dnf/yum install test`
    }
  };

  // Theme Toggle (defaults to neutral dark grey; optional stone-grey light mode)
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('ew-color-mode');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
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
      localStorage.setItem('ew-color-mode', next);
      syncThemeButton();
    });
  }

  // Interactive Architecture Flow Selection
  const diagram = document.getElementById('arch-diagram');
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
    repoLink: document.getElementById('insp-repo-link'),
    commitsLink: document.getElementById('insp-commits-link'),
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
    if (els.repoLink) {
      els.repoLink.href = info.repoUrl;
      els.repoLink.textContent = info.repoLabel + ' ↗';
    }
    if (els.commitsLink) {
      els.commitsLink.href = info.commitsUrl;
    }
    if (els.codeTitle) els.codeTitle.textContent = info.codeTitle;
    if (els.code) els.code.textContent = info.code;
  }

  function selectNode(nodeId, animate = true) {
    const info = NODES[nodeId] || NODES.overview;
    const isOverview = nodeId === 'overview';

    if (diagram) {
      diagram.setAttribute('data-focused', isOverview ? 'false' : 'true');
    }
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

  selectNode('overview', false);
})();
