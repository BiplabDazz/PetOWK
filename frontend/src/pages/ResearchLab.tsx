import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SITE_CONFIG } from "@/lib/siteConfig";

const ResearchLab = () => {
  useEffect(() => {
    document.title = "PetOWK Research Lab";
  }, []);

  return (
    <div className="research-lab">
      <style>{`
        .research-lab {
          --bg: #fbfbf8;
          --paper: #ffffff;
          --ink: rgba(15, 18, 22, 0.92);
          --muted: rgba(15, 18, 22, 0.68);
          --faint: rgba(15, 18, 22, 0.55);
          --border: rgba(15, 18, 22, 0.12);
          --accent: #0a7c6a;
          --accent2: #265dff;
          --warn: #a85b00;
          --max: 1080px;
          --radius: 16px;
          --shadow: 0 16px 50px rgba(0, 0, 0, 0.08);
          --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
          --sans: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji";
          --serif: ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
          min-height: 100vh;
          color: var(--ink);
          background:
            radial-gradient(1100px 420px at 20% 0%, rgba(10, 124, 106, 0.07), transparent 55%),
            radial-gradient(900px 380px at 90% 10%, rgba(38, 93, 255, 0.06), transparent 55%),
            linear-gradient(#ffffff, var(--bg));
          overflow-x: hidden;
          font-family: var(--sans);
        }

        .research-lab * { box-sizing: border-box; }
        .research-lab a { color: inherit; text-decoration: underline; text-decoration-color: rgba(15, 18, 22, 0.28); }
        .research-lab a:hover { text-decoration-color: rgba(15, 18, 22, 0.55); }

        .research-lab header {
          position: sticky;
          top: 0;
          z-index: 20;
          background: rgba(251, 251, 248, 0.88);
          backdrop-filter: blur(10px);
          border-bottom: 1px solid var(--border);
        }
        .research-lab .top {
          max-width: var(--max);
          margin: 0 auto;
          padding: 12px 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }
        .research-lab .brand {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .research-lab .lab-logo {
          height: 28px;
          width: auto;
          object-fit: contain;
        }
        .research-lab .brand strong {
          font-family: var(--serif);
          font-weight: 750;
          letter-spacing: 0.2px;
          font-size: 16px;
        }
        .research-lab .brand span {
          font-family: var(--mono);
          font-size: 12px;
          color: var(--faint);
        }
        .research-lab nav {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          justify-content: flex-end;
        }
        .research-lab .navlink {
          font-family: var(--mono);
          font-size: 12px;
          text-decoration: none;
          padding: 8px 10px;
          border-radius: 999px;
          border: 1px solid var(--border);
          background: rgba(255, 255, 255, 0.72);
          color: rgba(15, 18, 22, 0.82);
          transition: transform 0.15s ease, background 0.15s ease;
          white-space: nowrap;
        }
        .research-lab .navlink:hover {
          background: rgba(255, 255, 255, 1);
          transform: translateY(-1px);
        }
        .research-lab .navlink.primary {
          border-color: rgba(10, 124, 106, 0.22);
          background: rgba(10, 124, 106, 0.08);
          color: rgba(10, 124, 106, 0.95);
        }

        .research-lab main {
          max-width: var(--max);
          margin: 0 auto;
          padding: 28px 18px 80px;
        }

        .research-lab .paper {
          background: var(--paper);
          border: 1px solid var(--border);
          border-radius: calc(var(--radius) + 10px);
          box-shadow: var(--shadow);
          overflow: hidden;
        }
        .research-lab .titleblock {
          padding: 28px 26px 18px;
          border-bottom: 1px solid var(--border);
          position: relative;
        }
        .research-lab .titleblock::before {
          content: "";
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          height: 6px;
          background: linear-gradient(90deg, rgba(10, 124, 106, 0.85), rgba(38, 93, 255, 0.75));
        }
        .research-lab .kicker {
          font-family: var(--mono);
          font-size: 12px;
          color: var(--faint);
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .research-lab .badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 10px;
          border: 1px solid var(--border);
          border-radius: 999px;
          background: rgba(15, 18, 22, 0.03);
          color: rgba(15, 18, 22, 0.7);
          text-decoration: none;
        }
        .research-lab .dot {
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: var(--accent2);
          box-shadow: 0 0 0 4px rgba(38, 93, 255, 0.1);
        }
        .research-lab h1 {
          margin: 12px 0 8px;
          font-family: var(--serif);
          font-weight: 780;
          letter-spacing: 0.2px;
          font-size: clamp(26px, 3.4vw, 40px);
          line-height: 1.1;
        }
        .research-lab .subtitle {
          margin: 0;
          max-width: 72ch;
          color: var(--muted);
          line-height: 1.75;
          font-size: 15.2px;
        }
        .research-lab .meta {
          padding: 16px 26px 18px;
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 14px;
          border-bottom: 1px solid var(--border);
          background:
            radial-gradient(800px 260px at 10% 0%, rgba(10, 124, 106, 0.05), transparent 50%),
            radial-gradient(800px 260px at 90% 10%, rgba(38, 93, 255, 0.04), transparent 55%),
            rgba(15, 18, 22, 0.015);
        }
        .research-lab .abstract {
          padding: 14px 16px;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          background: rgba(255, 255, 255, 0.78);
        }
        .research-lab .abstract h2 {
          margin: 0 0 8px;
          font-family: var(--mono);
          font-size: 12px;
          letter-spacing: 0.16em;
          color: rgba(15, 18, 22, 0.64);
          text-transform: uppercase;
        }
        .research-lab .abstract p {
          margin: 0;
          color: var(--muted);
          line-height: 1.8;
          font-size: 14.5px;
        }
        .research-lab .sidefacts {
          display: grid;
          gap: 10px;
        }
        .research-lab .fact {
          padding: 12px 14px;
          border: 1px solid var(--border);
          border-radius: var(--radius);
          background: rgba(255, 255, 255, 0.78);
        }
        .research-lab .fact .label {
          font-family: var(--mono);
          font-size: 11.5px;
          color: var(--faint);
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }
        .research-lab .fact .value {
          margin-top: 7px;
          color: rgba(15, 18, 22, 0.84);
          font-size: 14px;
          line-height: 1.55;
        }
        .research-lab .body {
          padding: 18px 26px 26px;
          display: grid;
          grid-template-columns: 1fr;
          gap: 14px;
        }
        .research-lab .sec {
          border: 1px solid var(--border);
          border-radius: calc(var(--radius) + 6px);
          background: rgba(255, 255, 255, 0.9);
          overflow: hidden;
        }
        .research-lab .sec > .head {
          padding: 14px 16px;
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 10px;
          background: rgba(15, 18, 22, 0.02);
        }
        .research-lab .sec h3 {
          margin: 0;
          font-family: var(--serif);
          font-weight: 720;
          font-size: 18px;
          letter-spacing: 0.2px;
        }
        .research-lab .sec .tag {
          font-family: var(--mono);
          font-size: 11.5px;
          color: rgba(15, 18, 22, 0.55);
          border: 1px solid var(--border);
          border-radius: 999px;
          padding: 6px 10px;
          background: rgba(255, 255, 255, 0.8);
          white-space: nowrap;
        }
        .research-lab .sec .content {
          padding: 14px 16px 16px;
          color: var(--muted);
          line-height: 1.85;
          font-size: 14.8px;
        }
        .research-lab .cols {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 12px;
        }
        .research-lab .box {
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 12px 14px;
          background: rgba(15, 18, 22, 0.02);
        }
        .research-lab .box h4 {
          margin: 0 0 8px;
          font-family: var(--mono);
          font-size: 12px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: rgba(15, 18, 22, 0.64);
        }
        .research-lab .box ul {
          margin: 0;
          padding-left: 18px;
          color: var(--muted);
          line-height: 1.9;
          font-size: 14.2px;
        }
        .research-lab .callout {
          margin-top: 12px;
          border-left: 4px solid rgba(10, 124, 106, 0.55);
          background: rgba(10, 124, 106, 0.06);
          border-radius: 14px;
          padding: 12px 14px;
          color: rgba(15, 18, 22, 0.78);
        }
        .research-lab .callout b {
          color: rgba(15, 18, 22, 0.9);
          font-family: var(--mono);
          font-weight: 700;
        }
        .research-lab footer {
          padding: 16px 26px 22px;
          border-top: 1px solid var(--border);
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
          color: var(--faint);
          font-family: var(--mono);
          font-size: 12px;
          background: rgba(15, 18, 22, 0.012);
        }
        .research-lab footer .fine {
          max-width: 90ch;
          line-height: 1.7;
        }
        @media (max-width: 920px) {
          .research-lab .meta { grid-template-columns: 1fr; }
        }
        @media (max-width: 720px) {
          .research-lab .titleblock { padding: 22px 16px 14px; }
          .research-lab .meta { padding: 14px 16px 16px; }
          .research-lab .body { padding: 16px 16px 20px; }
          .research-lab footer { padding: 14px 16px 18px; }
          .research-lab .cols { grid-template-columns: 1fr; }
          .research-lab nav { gap: 8px; }
          .research-lab .navlink { padding: 7px 9px; }
        }
      `}</style>

      <header>
        <div className="top">
          <div className="brand">
            <img src="/petOWKlogo.png" alt="PetOWK" className="lab-logo" />
            <div>
              <strong>PetOWK Research Lab</strong>
              <span>veterinary-native AI systems</span>
            </div>
          </div>

          <nav aria-label="Research Lab navigation">
            <Link className="navlink primary" to="/">
              Back to Platform
            </Link>
            <a className="navlink" href="#vllm">
              VLLM
            </a>
            <a className="navlink" href="#method">
              Method
            </a>
            <a className="navlink" href="#status">
              Status
            </a>
            <a className="navlink" href="#contact">
              Contact
            </a>
          </nav>
        </div>
      </header>

      <main>
        <article className="paper" aria-label="PetOWK Research Lab page">
          <section className="titleblock">
            <div className="kicker">
              <a className="badge" href="#vllm">
                <span className="dot" aria-hidden="true"></span> Domain-constrained - Safety-first
              </a>
              <span>Non-diagnostic - Research transparency</span>
            </div>

            <h1>PetOWK VLLM: building a veterinary-native foundation model for animal health</h1>
            <p className="subtitle">
              This page documents the research direction behind PetOWK. The PetOWK Platform is a live interface for users,
              but the core research focus is the development of a veterinary-native large language model (VLLM) with strict
              scope boundaries, conservative behavior, and expert-in-the-loop validation.
            </p>
          </section>

          <section className="meta">
            <div className="abstract">
              <h2>Abstract</h2>
              <p>
                General-purpose LLMs can be unsafe when applied to veterinary contexts due to hallucination,
                missing species constraints, and overconfident recommendations. The PetOWK Research Lab explores
                how to design a domain-native intelligence layer for animal health by combining constrained knowledge
                scope, alignment research, evaluation benchmarks, and veterinarian review workflows.
              </p>
            </div>

            <aside className="sidefacts" aria-label="Quick facts">
              <div className="fact">
                <div className="label">Research Theme</div>
                <div className="value">Veterinary-native model behavior and evaluation.</div>
              </div>
              <div className="fact">
                <div className="label">Safety Posture</div>
                <div className="value">Conservative outputs; uncertainty-aware language.</div>
              </div>
              <div className="fact">
                <div className="label">Platform Role</div>
                <div className="value">Learning and validation interface for real-world questions.</div>
              </div>
            </aside>
          </section>

          <section className="body">
            <section className="sec" id="vllm">
              <div className="head">
                <h3>1. PetOWK VLLM</h3>
                <span className="tag">Core invention</span>
              </div>
              <div className="content">
                PetOWK VLLM is a <b>domain-constrained foundation model</b> designed exclusively for veterinary and animal-health
                knowledge. The model is guided by explicit scope boundaries and safety-oriented behavior, with validation through
                veterinarian review.
                <div className="cols">
                  <div className="box">
                    <h4>Principles</h4>
                    <ul>
                      <li>Domain-restricted knowledge scope</li>
                      <li>Species-aware reasoning structure</li>
                      <li>Conservative response behavior</li>
                      <li>Non-diagnostic decision support orientation</li>
                    </ul>
                  </div>
                  <div className="box">
                    <h4>Intended support</h4>
                    <ul>
                      <li>Triage-like reasoning support (non-diagnostic)</li>
                      <li>Nutrition and wellness logic</li>
                      <li>Literature synthesis and knowledge grounding</li>
                      <li>Institution-ready reliability checks</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            <section className="sec">
              <div className="head">
                <h3>2. Why generic LLMs fail in animal health</h3>
                <span className="tag">Motivation</span>
              </div>
              <div className="content">
                Many AI tools in animal health rely on general-purpose LLMs adapted through prompts or light fine-tuning.
                This introduces failure modes that are especially risky in veterinary contexts:
                <div className="cols">
                  <div className="box">
                    <h4>Common failure modes</h4>
                    <ul>
                      <li>Hallucinated drugs, dosages, or treatments</li>
                      <li>Ignoring species, age, and weight constraints</li>
                      <li>Overconfident tone under uncertainty</li>
                      <li>No protocol grounding (triage, escalation)</li>
                    </ul>
                  </div>
                  <div className="box">
                    <h4>What we study</h4>
                    <ul>
                      <li>Scope-control and refusal behavior</li>
                      <li>Uncertainty expression and safe language</li>
                      <li>Consistency across semantically similar queries</li>
                      <li>Evaluation beyond "helpful chat" metrics</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            <section className="sec" id="method">
              <div className="head">
                <h3>3. Research methodology</h3>
                <span className="tag">Approach</span>
              </div>
              <div className="content">
                The PetOWK Research Lab follows a research-led development process:
                <div className="cols">
                  <div className="box">
                    <h4>Workstreams</h4>
                    <ul>
                      <li>Dataset curation and filtering</li>
                      <li>Instruction and reasoning alignment</li>
                      <li>Safety and failure-mode analysis</li>
                      <li>Benchmark design for veterinary contexts</li>
                      <li>Expert-in-the-loop review workflows</li>
                    </ul>
                  </div>
                  <div className="box">
                    <h4>Evaluation focus</h4>
                    <ul>
                      <li>Hallucination resistance under pressure</li>
                      <li>Boundary violations and refusals</li>
                      <li>Species-aware sensitivity tests</li>
                      <li>Escalation language ("seek vet care")</li>
                      <li>Stability and reproducibility</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            <section className="sec">
              <div className="head">
                <h3>4. Role of the PetOWK Platform</h3>
                <span className="tag">Validation surface</span>
              </div>
              <div className="content">
                The PetOWK Platform serves as a controlled interface for real-world question patterns.
                It helps us decompose animal-health queries into structured inputs (species, age, weight, conditions)
                and evaluate how models behave in non-diagnostic workflows.
              </div>
            </section>

            <section className="sec" id="status">
              <div className="head">
                <h3>5. Current status</h3>
                <span className="tag">Foundation phase</span>
              </div>
              <div className="content">
                The Research Lab is in the foundation and research phase. The near-term priority is to establish:
                (1) safety behaviors and scope boundaries, (2) evaluation benchmarks, and (3) expert review loops -
                before any large-scale deployment.
              </div>
            </section>

            <section className="sec" id="contact">
              <div className="head">
                <h3>6. Research collaboration</h3>
                <span className="tag">Exploratory</span>
              </div>
              <div className="content">
                Collaboration discussions are research-focused and exploratory. If you are a veterinarian,
                academic researcher, or AI evaluation/safety specialist interested in veterinary-native models,
                you may reach out.
                <div
                  className="callout"
                  style={{ borderLeftColor: "rgba(38, 93, 255, 0.55)", background: "rgba(38, 93, 255, 0.05)" }}
                >
                  <b>Contact:</b> <a href={`mailto:${SITE_CONFIG.researchEmail}`}>{SITE_CONFIG.researchEmail}</a>
                  {" "} (include your background and collaboration interest)
                </div>
              </div>
            </section>
          </section>

          <footer>
            <div className="fine">
              This page is provided for research transparency and collaboration context. It does not provide veterinary diagnosis
              or clinical instructions.
            </div>
            <div>PetOWK Research Lab (Open Source)</div>
          </footer>
        </article>
      </main>
    </div>
  );
};

export default ResearchLab;
