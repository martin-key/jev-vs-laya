import type { Metadata } from "next";
import Link from "next/link";
import { REPO_URL } from "@/components/Brand";
import { CodeBlock } from "@/components/CodeBlock";
import {
  ChoiceViz,
  HeroFlow,
  NoulViz,
  Playground,
  RaceLanes,
  RoutingDiagram,
  ScoreViz,
  UseIcon,
  ValleyDiagram,
} from "@/components/guide/Visuals";
import { JEV_PRICING, LAYA_PRICING } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "How decision models work · Jev vs Laya",
  description:
    "What Jev and Laya are, how System One decision models work, how they differ from chat LLMs, and how to run each one correctly.",
};

const SKILL_URL = `${REPO_URL}/tree/main/plugins/jev-router`;

const TOC = [
  ["what", "What they are"],
  ["idea", "The big idea"],
  ["how", "How a call works"],
  ["try", "Try it"],
  ["inside", "Inside the engines"],
  ["vs-llm", "Versus a chat LLM"],
  ["compare", "Jev vs Laya"],
  ["uses", "Where they shine"],
  ["run-jev", "Run Jev"],
  ["run-laya", "Run Laya"],
  ["routing", "Route Claude with Jev"],
] as const;

const JEV_CURL = `curl https://api.typesafe.ai/v1/systemone \\
  -H "Authorization: Bearer $TYPESAFE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
  "model": "jev-latest",
  "state": { "ticket": "I was charged twice for March. Refund it or we cancel." },
  "questions": {
    "team": {
      "type": "choice",
      "instructions": "Which team should handle \`ticket\`?",
      "criteria": {
        "billing": "invoices, charges, refunds",
        "technical": "bugs, outages, errors",
        "other": "anything else"
      }
    },
    "urgency": {
      "type": "score",
      "instructions": "How urgent is \`ticket\`?",
      "criteria": ["can wait a week", "this week", "today", "right now"]
    },
    "churn_risk": {
      "type": "noul",
      "instructions": "\`ticket\` threatens to cancel the account."
    }
  }
}'`;

const JEV_RESPONSE = `{
  "model": "jev-1.14.0",
  "answers": {
    "team":       { "type": "choice", "choice": "billing", "confidence": 0.93,
                    "probabilities": { "billing": 0.95, "technical": 0.02, "other": 0.03 } },
    "urgency":    { "type": "score", "score": 2.4, "confidence": 0.61, "probabilities": { ... } },
    "churn_risk": { "type": "noul", "noul": 0.97 }
  },
  "usage": { "input_tokens": 142, "output_tokens": 9 }
}`;

const JEV_SDK = `# Python: pip install typesafe-sdk   (reads TYPESAFE_API_KEY)
from typesafe_sdk import TypeSafeClient, Choice, Noul

client = TypeSafeClient(model="jev-latest")
r = client.system_one(
    state={"ticket": "I was charged twice for March."},
    questions={
        "team": Choice(instructions="Which team should handle \`ticket\`?",
                       criteria={"billing": "charges, refunds", "technical": "bugs", "other": "anything else"}),
        "churn_risk": Noul(instructions="\`ticket\` threatens to cancel the account."),
    },
)
print(r.answers["team"].choice, r.answers["churn_risk"].noul)

// TypeScript: npm i @typesafe-ai/sdk   (Node 22+)
import { TypeSafeClient, choice, noul } from "@typesafe-ai/sdk";`;

const LAYA_INSTALL = `# Python 3.10+. A CPU-only torch keeps the install small on machines without a GPU:
python3 -m venv .venv
.venv/bin/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/bin/python -m pip install "laya[serve]"

# Serve the Jev-compatible API on localhost:8000
LAYA_HOST=127.0.0.1 LAYA_PORT=8000 LAYA_DEVICE=cpu .venv/bin/laya-serve

# Same request body as Jev; "model" is optional (the router picks a checkpoint)
curl localhost:8000/v1/systemone -H 'content-type: application/json' -d '{
  "state": {"body": "billed twice, refund please or we cancel"},
  "questions": {"dept": {"type": "choice", "instructions": "Which team?",
                "criteria": {"billing": "refunds", "tech": "bugs"}}}
}'`;

const LAYA_PY = `# Or skip HTTP and call it in-process
import laya

agent = laya.Agent()
out = agent.predict(
    "We were billed twice for March. Refund it today or we cancel.",
    {"department": {"type": "choice", "instructions": "Which department should handle this?",
                    "criteria": {"billing": "invoices, refunds", "technical": "bugs, outages"}}},
)
a = out["answers"]["department"]
a["choice"], a["route"]      # e.g. 'billing', 'auto'  (gate on route or answer_confidence)`;

const SKILL_INSTALL = `# Claude Code: install the skill as a plugin from this repo
claude plugin marketplace add martin-key/jev-vs-laya
claude plugin install jev-router@jev-vs-laya

# Point it at an engine
export TYPESAFE_API_KEY=...                               # Jev
# export SYSTEMONE_URL=http://localhost:8000/v1/systemone   # or Laya`;

const ROUTE_EXAMPLE = `$ python3 scripts/route.py "Refactor our payment service to use dependency injection"
{
  "tier": "large",
  "model": "claude-opus-5-5",
  "reasons": [
    "difficulty 2.31 of 3 -> large"
  ],
  "domain": "code",
  "needs_tools": 0.71,
  ...
}

$ python3 scripts/route.py "What's the capital of Portugal?"
{ "tier": "small", "model": "claude-haiku-5-5", "reasons": ["difficulty 0.12 of 3 -> small"], ... }`;

const ROUTE_API = `import json, subprocess
import anthropic

def route(prompt: str) -> str:
    out = subprocess.run(["python3", "scripts/route.py", prompt], capture_output=True, text=True)
    pick = json.loads(out.stdout)
    return pick.get("model") or pick["fallback"]   # router down -> middle tier

prompt = "Summarise this contract clause in plain English: ..."
reply = anthropic.Anthropic().messages.create(
    model=route(prompt), max_tokens=1024,
    messages=[{"role": "user", "content": prompt}],
)`;

export default function GuidePage() {
  return (
    <div className="pt-12 sm:pt-16">
      <header className="relative">
        <div className="text-center">
          <p className="text-muted text-sm tracking-wide uppercase">A visual guide · 5 minute read</p>
          <h1 className="mx-auto mt-3 max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
            How decision models
            <br />
            like <span className="text-gradient-jev">Jev</span> and{" "}
            <span className="text-gradient-laya">Laya</span> work
          </h1>
          <p className="text-muted mx-auto mt-5 max-w-2xl text-lg">
            A chat model writes. A decision model <span className="text-text">decides</span>: it reads your
            text once and returns typed answers with probabilities in a fraction of a second. Here is what
            that means, how to run each one, and how to let one pick the right Claude model for the job.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#what" className="btn-primary">
              Start reading
            </a>
            <Link
              href="/classifier"
              className="border-line rounded-full border bg-white/5 px-5 py-2 text-sm font-medium transition hover:bg-white/10"
            >
              See them live
            </Link>
          </div>
        </div>
        <div className="card grid-bg mx-auto mt-12 max-w-5xl overflow-hidden p-4 sm:p-8">
          <HeroFlow />
        </div>
      </header>

      <nav aria-label="On this page" className="mt-10 flex flex-wrap justify-center gap-2">
        {TOC.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="border-line text-muted hover:text-text rounded-full border bg-white/5 px-3 py-1.5 text-sm transition hover:bg-white/10"
          >
            {label}
          </a>
        ))}
      </nav>

      {/* What they are */}
      <Section id="what" n="01" title="What Jev and Laya are">
        <p className="text-muted max-w-3xl">
          Both are <strong className="text-text">System One decision models</strong>. The name borrows
          Kahneman&apos;s split between fast, intuitive System 1 thinking and slow, deliberate System 2. A
          decision model reads natural language like an LLM does, but instead of writing a reply it returns{" "}
          <strong className="text-text">typed answers with probabilities</strong> that your code can branch on
          directly. TypeSafe calls it &quot;a frontier-intelligence function call: unstructured state in,
          typed probabilistic decisions out.&quot;
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="card border-jev/25 p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-gradient-jev text-xl font-semibold">Jev</h3>
              <span className="text-muted text-xs">by TypeSafe · hosted API</span>
            </div>
            <p className="text-muted mt-3 text-sm">
              A closed, hosted model behind <Code>api.typesafe.ai/v1/systemone</Code>. Trained with RLCD
              (reinforcement learning for calibrated decisions). TypeSafe reports 70 to 500 ms end to end, 64k
              tokens of context per request (262k behind an opt-in header), up to 255 options per question,
              and says Jev is not trained on customer requests.
            </p>
            <p className="tabular mt-4 text-2xl font-semibold">
              ${JEV_PRICING.inputPerMillionTokens}
              <span className="text-muted text-sm font-normal"> / 1M input tokens · output free</span>
            </p>
          </div>
          <div className="card border-laya/25 p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-gradient-laya text-xl font-semibold">Laya</h3>
              <span className="text-muted text-xs">open source · Apache-2.0</span>
            </div>
            <p className="text-muted mt-3 text-sm">
              Open weights from Convai Innovations (<Code>convaiinnovations/laya</Code> on Hugging Face) that
              you run yourself, on CPU or GPU, or call through the hosted <Code>api.laya-ai.com</Code>. Its
              server, <Code>laya-serve</Code>, speaks the same <Code>/v1/systemone</Code> protocol as Jev, so
              a Jev client only needs a new base URL. Text, images, audio and video, with calibrated abstain
              and review flags.
            </p>
            <p className="tabular mt-4 text-2xl font-semibold">
              $0
              <span className="text-muted text-sm font-normal">
                {" "}
                self-hosted · ${LAYA_PRICING.perThousandCalls} / 1,000 calls hosted
              </span>
            </p>
          </div>
        </div>
      </Section>

      {/* The big idea */}
      <Section id="idea" n="02" title="The big idea: System 1, not System 2">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr] lg:items-center [&>*]:min-w-0">
          <div className="text-muted space-y-4">
            <p>
              Psychologist Daniel Kahneman described two modes of thinking.{" "}
              <span className="text-text">System 2</span> is slow and deliberate: you work it out step by
              step. <span className="text-text">System 1</span> is fast and intuitive: you glance at an email
              and just know it is spam.
            </p>
            <p>
              Chat LLMs work like System 2. They write their answer one token at a time, which is great for
              essays and code but slow, costly and hard to parse when all you need is a decision.
            </p>
            <p>
              Jev and Laya work like System 1. They read the input once and return every answer together,
              already typed and scored. Nothing to parse, and nothing outside the options you gave.
            </p>
          </div>
          <RaceLanes />
        </div>
      </Section>

      {/* How a call works */}
      <Section id="how" n="03" title="How a call works">
        <p className="text-muted max-w-3xl">
          Every call has the same shape. You send a <Code>state</Code> (any text, a JSON object or an array)
          and a set of named <Code>questions</Code>. The model reads the state once and answers every question
          in the same forward pass, so asking three questions costs about the same as asking one. There are
          three question types:
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <TypeCard
            type="choice"
            color="text-jev"
            title="Pick one option"
            body="A named set of options, each with a short description. Returns the pick, a probability for every option and a confidence."
            example="Which team should handle this ticket?"
          >
            <ChoiceViz />
          </TypeCard>
          <TypeCard
            type="score"
            color="text-laya"
            title="Place it on a scale"
            body="An ordered rubric, up to 10 levels on Jev, each level described. Returns the probability-weighted level."
            example="How urgent is it, 0 to 3?"
          >
            <ScoreViz />
          </TypeCard>
          <TypeCard
            type="noul"
            color="text-encorp"
            title="Yes or no, as a probability"
            body="A statement to judge. Returns P(true) from 0 to 1. A value near 0.5 means unsure, not “medium”."
            example="Does it threaten to cancel?"
          >
            <NoulViz />
          </TypeCard>
        </div>
      </Section>

      {/* Try it */}
      <Section id="try" n="04" title="Try it: the same three questions, three inputs">
        <p className="text-muted mb-6 max-w-3xl">
          Pick an example. The questions stay the same; only the state changes. Watch how the answers and
          their probabilities move.
        </p>
        <Playground />
      </Section>

      {/* Inside the engines */}
      <Section id="inside" n="05" title="Inside the engines">
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
          <div className="card border-laya/25 p-5 sm:p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-gradient-laya text-lg font-semibold">Laya: every answer is a valley</h3>
              <span className="text-muted text-xs">open source</span>
            </div>
            <div className="mt-4">
              <ValleyDiagram />
            </div>
            <p className="text-muted mt-3 text-sm">
              Laya puts a small decision engine on top of a frozen language model that reads the input. Each
              possible answer becomes a valley; the input is dropped in like a particle and settles where it
              fits best. Where it lands is the answer and how deep it lands is the probability. It is
              deterministic, costs the same every time and generates no text.
            </p>
            <ul className="text-muted mt-4 grid gap-2 text-sm sm:grid-cols-2">
              <li className="card p-3">
                <span className="text-text font-medium">abstain</span>: it declines to answer when it would be
                too likely to be wrong.
              </li>
              <li className="card p-3">
                <span className="text-text font-medium">prediction set</span>: every option still plausible.
                More than one means the input is ambiguous.
              </li>
              <li className="card p-3">
                <span className="text-text font-medium">unbound</span>: the input looks unlike anything it
                knows.
              </li>
              <li className="card p-3">
                <span className="text-text font-medium">answer_confidence</span>: the probability of the
                answer it gave. Gate on this one.
              </li>
            </ul>
          </div>
          <div className="card border-jev/25 p-5 sm:p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-gradient-jev text-lg font-semibold">Jev: trained to be calibrated</h3>
              <span className="text-muted text-xs">hosted API</span>
            </div>
            <CalibrationViz />
            <p className="text-muted mt-3 text-sm">
              TypeSafe trains Jev with RLCD, reinforcement learning for calibrated decisions. The goal is that
              its probabilities mean what they say: across many answers given with 0.9 confidence, about 9 in
              10 should be right. That makes the number safe to branch on, for example to send anything under
              0.7 to a person.
            </p>
            <p className="text-muted mt-3 text-sm">
              Calibration holds over groups of answers. It never promises that one particular answer is
              correct.
            </p>
          </div>
        </div>
      </Section>

      {/* Versus a chat LLM */}
      <Section id="vs-llm" n="06" title="How they differ from a standard LLM">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-muted border-line border-b text-xs tracking-wide uppercase">
              <tr>
                <th className="p-4 font-medium"> </th>
                <th className="p-4 font-medium">Chat LLM (System 2)</th>
                <th className="p-4 font-medium">Decision model (System 1)</th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {[
                ["Output", "Free text you must parse", "Typed answers: choice, score, noul"],
                ["How it runs", "One token at a time", "All questions in one forward pass"],
                ["Speed", "Seconds, grows with output length", "Tens to hundreds of milliseconds"],
                ["Cost", "Input plus output tokens", "Input only (Jev), or nothing self-hosted (Laya)"],
                [
                  "Uncertainty",
                  "Hidden; it sounds sure either way",
                  "A calibrated probability on every answer",
                ],
                [
                  "Failure mode",
                  "Off-format text, invented options",
                  "Always a valid option; may be wrong or unsure",
                ],
                [
                  "Good at",
                  "Writing, code, reasoning, explaining",
                  "Routing, triage, gating, scoring, moderation",
                ],
                ["Cannot", "Guarantee a schema", "Write a reply, code or an explanation"],
              ].map(([k, a, b]) => (
                <tr key={k}>
                  <td className="text-text p-4 font-medium">{k}</td>
                  <td className="text-muted p-4">{a}</td>
                  <td className="p-4">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-muted mt-4 max-w-3xl text-sm">
          They work best together: the decision model makes the fast call (where does this go, is it safe, how
          hard is it) and a generative model does the work only when it is needed. Calibration is measured
          over many answers; it does not promise that any single answer is right.
        </p>
      </Section>

      {/* Jev and Laya compared */}
      <Section id="compare" n="07" title="Jev and Laya, side by side">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-muted border-line border-b text-xs tracking-wide uppercase">
              <tr>
                <th className="p-4 font-medium"> </th>
                <th className="text-jev p-4 font-medium">Jev</th>
                <th className="text-laya p-4 font-medium">Laya</th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {[
                [
                  "Where it runs",
                  "TypeSafe's hosted API only",
                  "Your machine, your cloud, or api.laya-ai.com",
                ],
                ["Weights", "Closed", "Open, Apache-2.0"],
                ["Inputs", "Text (images in preview)", "Text, images, audio, video"],
                ["Context", "64k tokens per request, 262k opt-in", "Up to 73,728 tokens (default engine)"],
                ["Options per choice", "Up to 255", "About 20 short options before labels get trimmed"],
                [
                  "Confidence",
                  "(n·p_max − 1) / (n − 1)",
                  "1 − normalised entropy; gate on answer_confidence",
                ],
                [
                  "Can learn from your data",
                  "No, only prompted",
                  "Yes: fine-tune, calibrate or continuous learning*",
                ],
                ["Languages", "English best", "100+ via the multilingual checkpoint and router"],
              ].map(([k, a, b]) => (
                <tr key={k}>
                  <td className="text-text p-4 font-medium">{k}</td>
                  <td className="text-muted p-4">{a}</td>
                  <td className="text-muted p-4">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-muted mt-4 max-w-3xl text-xs">
          * Laya&apos;s continuous learning (<Code>laya.Learner</Code>) ships in a separate package under a
          noncommercial licence; the rest of Laya is Apache-2.0. Benchmark claims differ by source:
          Laya&apos;s README reports Jev leading zero-shot and on large label sets, and Laya leading once
          taught on your rows. Test both on your own data, which is what the demos in this app are for.
        </p>
      </Section>

      {/* Where they shine */}
      <Section id="uses" n="08" title="Where they shine">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {USES.map((u) => (
            <div
              key={u.title}
              className="card group p-5 transition hover:-translate-y-0.5 hover:border-white/20"
            >
              <div className="text-encorp flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                <UseIcon kind={u.icon} />
              </div>
              <h3 className="mt-4 font-semibold">{u.title}</h3>
              <p className="text-muted mt-1 text-sm">{u.body}</p>
              <p className="text-muted mt-3 font-mono text-xs">{u.q}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Running Jev */}
      <Section id="run-jev" n="09" title="Running Jev correctly">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr] [&>*]:min-w-0">
          <div>
            <ol className="space-y-3 text-sm">
              <Step n={1}>
                Create a key at{" "}
                <ExtLink href="https://console.typesafe.ai/keys">console.typesafe.ai/keys</ExtLink> and keep
                it server-side as <Code>TYPESAFE_API_KEY</Code>. The API does not support calls straight from
                a browser, which is why this app uses a local proxy in development.
              </Step>
              <Step n={2}>
                Pin a version in production (<Code>jev-1.14.0</Code>) and use <Code>jev-latest</Code> while
                exploring.
              </Step>
              <Step n={3}>
                Write each instruction as the full question, because question ids are not sent to the model.
                Ask for a judgment a knowledgeable person makes in a second, not &quot;analyse this and
                decide&quot;.
              </Step>
              <Step n={4}>
                Put all questions about one state in one request: they run in parallel and you pay for the
                input once. Use a second request only when it depends on the first answer.
              </Step>
              <Step n={5}>
                Point at parts of a structured state with backtick paths, such as{" "}
                <Code>`ticket.messages[0].text`</Code>, and add an <Code>other</Code> option when the list may
                not cover every input.
              </Step>
              <Step n={6}>
                Branch on <Code>confidence</Code> or the probabilities, and send low-confidence answers to a
                human or a bigger model. Handle <Code>429</Code> (rate limit) and <Code>529</Code>{" "}
                (overloaded) with a retry.
              </Step>
            </ol>
          </div>
          <div className="space-y-4">
            <CodeBlock title="request · curl" code={JEV_CURL} />
            <CodeBlock title="response" code={JEV_RESPONSE} />
            <CodeBlock title="official SDKs" code={JEV_SDK} />
          </div>
        </div>
      </Section>

      {/* Running Laya */}
      <Section id="run-laya" n="10" title="Running Laya correctly">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr] [&>*]:min-w-0">
          <div>
            <ol className="space-y-3 text-sm">
              <Step n={1}>
                Install the <Code>laya[serve]</Code> extra from PyPI (Python 3.10+), which brings the server
                with the current library. The separate <Code>laya-serve</Code> package on PyPI is an older 0.2
                release. The first call downloads weights from Hugging Face; plan for a few GB of RAM.
              </Step>
              <Step n={2}>
                Bind to <Code>127.0.0.1</Code> on a laptop. The server listens on <Code>0.0.0.0:8000</Code> by
                default with no auth; set <Code>LAYA_API_KEY</Code> before exposing it, and clients then send{" "}
                <Code>Authorization: Bearer</Code>.
              </Step>
              <Step n={3}>
                One request is one shared state. For one answer per record, send <Code>states</Code> to{" "}
                <Code>/v1/systemone/batch</Code> (up to 64), not several records packed into one state.
              </Step>
              <Step n={4}>
                Gate on <Code>answer_confidence</Code> (the probability of the reported answer), with a
                threshold fitted on your own data. Laya&apos;s <Code>confidence</Code> measures entropy and is
                computed differently from Jev&apos;s, so a Jev threshold does not carry over. In Python, the
                agent also returns a <Code>route</Code> of <Code>auto</Code> or <Code>review</Code>.
              </Step>
              <Step n={5}>
                Keep a <Code>choice</Code> question to about 20 short, distinct options, and avoid{" "}
                <Code>yes</Code>/<Code>no</Code> or <Code>true</Code>/<Code>false</Code> as option names; use
                a <Code>noul</Code> for yes/no. Give every <Code>score</Code> level a description.
              </Step>
              <Step n={6}>
                To call it from this app in the browser, the server must send CORS headers, which{" "}
                <Code>laya-serve</Code> does not do on its own. Use <Code>npm run dev</Code> (local proxy) or
                a CORS wrapper, then set the Laya endpoint in API keys.
              </Step>
            </ol>
          </div>
          <div className="space-y-4">
            <CodeBlock title="install and serve" code={LAYA_INSTALL} />
            <CodeBlock title="python, in-process" code={LAYA_PY} />
          </div>
        </div>
      </Section>

      {/* Routing */}
      <Section id="routing" n="11" title="Let Jev pick the Claude model">
        <p className="text-muted max-w-3xl">
          A decision call costs a fraction of a cent and returns in well under a second, so it is cheap to ask
          it first which model a request deserves. The <strong className="text-text">jev-model-router</strong>{" "}
          skill asks four questions (how hard, which domain, needs tools, sensitive) and maps the answers to
          Haiku, Sonnet or Opus. It works with Jev or Laya, because both speak the same protocol, and it uses
          the same questions as Laya&apos;s built-in <Code>router_questions()</Code> preset.
        </p>
        <div className="mt-6">
          <RoutingDiagram />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          {[
            ["Score below 1", "Haiku", "lookups, one-liners, small talk"],
            ["Score 1 to 2", "Sonnet", "several steps, normal writing and code"],
            ["Score 2 and up", "Opus", "long reasoning, specialist work"],
            ["Unsure or sensitive", "One tier up", "uncertainty fails safe to the stronger model"],
          ].map(([when, pick, ex]) => (
            <div key={when} className="card p-5">
              <p className="text-muted text-xs">{when}</p>
              <p className="mt-1 text-lg font-semibold">{pick}</p>
              <p className="text-muted mt-1 text-sm">{ex}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
          <CodeBlock title="install the skill" code={SKILL_INSTALL} />
          <CodeBlock title="what it returns" code={ROUTE_EXAMPLE} />
        </div>
        <div className="mt-4">
          <CodeBlock title="use the pick with the Claude API" code={ROUTE_API} />
        </div>
        <p className="text-muted mt-4 text-sm">
          Once installed, ask Claude &quot;which model should handle this?&quot; or &quot;route these tickets
          to the cheapest model that can answer each&quot;. Other ways to install (plain skill folder, or a
          zip for the Claude apps) are in the <ExtLink href={SKILL_URL}>skill&apos;s README</ExtLink>. The
          example scores above are illustrative.
        </p>
      </Section>

      <section className="mt-16 grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div className="card p-6">
          <h2 className="text-sm font-semibold">Sources</h2>
          <ul className="text-muted mt-3 space-y-1.5 text-sm">
            <li>
              <ExtLink href="https://docs.typesafe.ai/introduction/quickstart">TypeSafe quickstart</ExtLink>{" "}
              and <ExtLink href="https://docs.typesafe.ai/api/system-one">System One API reference</ExtLink>
            </li>
            <li>
              <ExtLink href={JEV_PRICING.source}>Introducing System One models and Jev</ExtLink> (pricing,
              latency)
            </li>
            <li>
              <ExtLink href="https://github.com/NandhaKishorM/laya">NandhaKishorM/laya</ExtLink> README and{" "}
              <ExtLink href="https://github.com/NandhaKishorM/laya/blob/main/docs/http-api.md">
                HTTP API
              </ExtLink>
            </li>
            <li>
              <ExtLink href="https://huggingface.co/convaiinnovations/laya">convaiinnovations/laya</ExtLink>{" "}
              on Hugging Face
            </li>
          </ul>
          <p className="text-muted mt-3 text-xs">
            Checked November 2026. Speeds and benchmarks are vendor-reported.
          </p>
        </div>
        <div className="card flex flex-col justify-between gap-4 p-6">
          <div>
            <h2 className="text-sm font-semibold">See them decide</h2>
            <p className="text-muted mt-1 text-sm">
              Run both models side by side on documents, Snake and Glide, with live cost counters.
            </p>
          </div>
          <div>
            <Link href="/classifier" className="btn-primary">
              Open the demos
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function Section({
  id,
  n,
  title,
  children,
}: {
  id: string;
  n: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mt-16 scroll-mt-24">
      <div className="mb-5 flex items-baseline gap-3">
        <span className="text-muted font-mono text-xs">{n}</span>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="card flex gap-3 p-4">
      <span className="border-line tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs">
        {n}
      </span>
      <span className="text-muted leading-relaxed">{children}</span>
    </li>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="text-text rounded bg-white/10 px-1 py-0.5 font-mono text-[0.85em]">{children}</code>
  );
}

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="text-text hover:text-encorp underline">
      {children}
    </a>
  );
}

function TypeCard({
  type,
  color,
  title,
  body,
  example,
  children,
}: {
  type: string;
  color: string;
  title: string;
  body: string;
  example: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col p-5">
      <div className="flex items-center justify-between">
        <span className={`border-line rounded-full border px-2 py-0.5 font-mono text-xs ${color}`}>
          {type}
        </span>
        <span className="text-muted text-xs italic">&ldquo;{example}&rdquo;</span>
      </div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="text-muted mt-1 text-sm">{body}</p>
      <div className="mt-auto pt-5">{children}</div>
    </div>
  );
}

/** Reliability diagram: a calibrated model's accuracy tracks its confidence (illustrative). */
function CalibrationViz() {
  const pts = [
    [0.55, 0.53],
    [0.65, 0.66],
    [0.75, 0.73],
    [0.85, 0.86],
    [0.95, 0.94],
  ];
  const x = (v: number) => 40 + ((v - 0.5) / 0.5) * 230;
  const y = (v: number) => 190 - ((v - 0.5) / 0.5) * 160;
  return (
    <svg viewBox="0 0 300 220" className="mt-4 h-auto w-full" role="img" aria-labelledby="calib-title">
      <title id="calib-title">
        Calibration: for a well-calibrated model, answers given with confidence 0.9 are right about 90% of the
        time, so the points sit on the diagonal.
      </title>
      <rect
        x="40"
        y="30"
        width="230"
        height="160"
        fill="rgba(255,255,255,0.02)"
        stroke="rgba(255,255,255,0.08)"
      />
      <line
        x1={x(0.5)}
        y1={y(0.5)}
        x2={x(1)}
        y2={y(1)}
        stroke="rgba(255,255,255,0.25)"
        strokeDasharray="4 4"
      />
      {pts.map(([c, a], i) => (
        <g key={c}>
          <rect
            x={x(c) - 14}
            y={y(a)}
            width="28"
            height={190 - y(a)}
            rx="4"
            fill="rgba(167,139,250,0.25)"
            stroke="#a78bfa"
            strokeOpacity="0.6"
            className="grow-y"
            style={{ animationDelay: `${i * 0.1}s` }}
          />
        </g>
      ))}
      <text x="155" y="212" textAnchor="middle" fontSize="10" fill="#8b90a7">
        confidence the model gave
      </text>
      <text x="14" y="110" textAnchor="middle" fontSize="10" fill="#8b90a7" transform="rotate(-90 14 110)">
        how often it was right
      </text>
      <text x={x(0.98)} y={y(0.98) - 6} textAnchor="end" fontSize="10" fill="#c4b5fd">
        perfect calibration
      </text>
    </svg>
  );
}

const USES = [
  {
    icon: "route" as const,
    title: "Model routing",
    body: "Send easy requests to a small model and hard ones to a big one, decided in one cheap call.",
    q: "score: how hard is this request?",
  },
  {
    icon: "triage" as const,
    title: "Ticket and email triage",
    body: "Team, urgency, sentiment and churn risk for every message, before a person opens it.",
    q: "choice: which team handles it?",
  },
  {
    icon: "guard" as const,
    title: "Prompt guardrails",
    body: "Flag jailbreaks, prompt injection and data leaks in front of an LLM, in milliseconds.",
    q: "noul: is this a prompt injection?",
  },
  {
    icon: "moderate" as const,
    title: "Content moderation",
    body: "Toxicity, harassment and threats as calibrated probabilities you can set thresholds on.",
    q: "noul: is this harassment?",
  },
  {
    icon: "score" as const,
    title: "Scoring and ranking",
    body: "Lead quality, review sentiment or document relevance on a rubric you define.",
    q: "score: how strong is this lead, 0 to 4?",
  },
  {
    icon: "agent" as const,
    title: "Fast agent steps",
    body: "Next-move decisions for agents and games, like the Snake and Glide demos in this app.",
    q: "choice: up, down, left or right?",
  },
];
