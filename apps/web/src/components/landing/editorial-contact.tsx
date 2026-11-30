"use client";

import * as React from "react";
import { ArrowUpRight, Check, Copy, Mail } from "lucide-react";

const CONTACT_EMAIL = "suhelali72786@gmail.com";
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${CONTACT_EMAIL}`;
const FORMSUBMIT_ACTION = `https://formsubmit.co/${CONTACT_EMAIL}`;

const INQUIRY_TOPICS = [
  "Platform Evaluation",
  "Technical Support",
  "Research Inquiry",
  "Privacy & Compliance",
] as const;

export function EditorialContact() {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [topic, setTopic] = React.useState<string>(INQUIRY_TOPICS[0]);
  const [message, setMessage] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [status, setStatus] = React.useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const handleCopyEmail = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);

    if (name.trim().length < 2) {
      setStatus({ kind: "error", text: "Please enter your name (at least 2 characters)." });
      return;
    }
    if (!email.includes("@")) {
      setStatus({ kind: "error", text: "Please enter a valid email address." });
      return;
    }
    if (message.trim().length < 10) {
      setStatus({ kind: "error", text: "Please enter a message (at least 10 characters)." });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(FORMSUBMIT_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
          _subject: `[FaceLens] ${topic} from ${name.trim()}`,
          _template: "table",
        }),
      });

      if (!response.ok) {
        throw new Error("Unable to deliver message right now.");
      }

      setStatus({
        kind: "success",
        text: `Message sent directly to ${CONTACT_EMAIL}.`,
      });
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus({
        kind: "error",
        text: `Could not send via FormSubmit right now. You can email ${CONTACT_EMAIL} directly.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="border-b border-white/[0.14] bg-[#0B0B0B] py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-[1380px] gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
        {/* Left Editorial Info Column */}
        <div className="flex flex-col justify-between lg:col-span-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#858585]">
              DIRECT DISPATCH // CONTACT
            </p>
            <h2
              id="contact-heading"
              className="mt-4 font-display text-4xl font-bold uppercase leading-[0.98] tracking-[-0.02em] text-[#F4F4F4] sm:text-5xl"
            >
              CONNECT WITH
              <br />
              <span className="text-[#D6D6D6]">FACELENS.</span>
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#858585]">
              Questions about private visual collection workflows, local browser storage, or
              research evaluations? Send a direct note—messages are routed straight to Gmail.
            </p>

            {/* Direct Gmail Box */}
            <div className="mt-8 border border-white/[0.14] bg-[#050505] p-5">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#858585]">
                <span>DIRECT GMAIL INBOX</span>
                <span className="text-[#D6D6D6]">FORMSUBMIT.CO</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-flex items-center gap-2 font-mono text-sm text-[#F4F4F4] transition-colors hover:text-[#D6D6D6]"
                >
                  <Mail className="h-4 w-4 text-[#858585]" aria-hidden="true" />
                  <span>{CONTACT_EMAIL}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  aria-label="Copy email address"
                  className="inline-flex items-center gap-1.5 border border-white/[0.14] bg-[#0B0B0B] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#D6D6D6] transition-colors hover:border-white/35 hover:text-[#F4F4F4]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/[0.14] pt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-[#858585]">
            <div>
              <p className="text-[#F4F4F4]">ROUTING</p>
              <p className="mt-1">Direct to Gmail</p>
            </div>
            <div>
              <p className="text-[#F4F4F4]">SCOPE</p>
              <p className="mt-1">Authorized Research</p>
            </div>
          </div>
        </div>

        {/* Right FormSubmit.co Editorial Form */}
        <div className="border border-white/[0.14] bg-[#050505] p-6 sm:p-8 lg:col-span-7">
          <form
            action={FORMSUBMIT_ACTION}
            method="POST"
            onSubmit={handleSubmit}
            className="flex flex-col gap-5"
            noValidate
          >
            <input type="hidden" name="_template" value="table" />

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-name"
                  className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D6D6D6]"
                >
                  Full Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 border border-white/[0.14] bg-[#0B0B0B] px-3.5 text-sm text-[#F4F4F4] placeholder:text-[#858585]/60 focus:border-white/45 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-email"
                  className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D6D6D6]"
                >
                  Your Email
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  placeholder="researcher@organization.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 border border-white/[0.14] bg-[#0B0B0B] px-3.5 text-sm text-[#F4F4F4] placeholder:text-[#858585]/60 focus:border-white/45 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D6D6D6]">
                Inquiry Focus
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {INQUIRY_TOPICS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopic(item)}
                    className={`border px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                      topic === item
                        ? "border-white/45 bg-[#151515] text-[#F4F4F4]"
                        : "border-white/[0.12] bg-[#0B0B0B] text-[#858585] hover:text-[#F4F4F4]"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="contact-message"
                  className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D6D6D6]"
                >
                  Message
                </label>
                <span className="font-mono text-[10px] text-[#858585]">
                  {message.length} chars
                </span>
              </div>
              <textarea
                id="contact-message"
                name="message"
                required
                rows={4}
                placeholder="Describe your collection workflow or inquiry..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="border border-white/[0.14] bg-[#0B0B0B] p-3.5 text-sm text-[#F4F4F4] placeholder:text-[#858585]/60 focus:border-white/45 focus:outline-none"
              />
            </div>

            {status ? (
              <div
                role={status.kind === "error" ? "alert" : "status"}
                className={`border px-4 py-3 text-xs ${
                  status.kind === "success"
                    ? "border-white/30 bg-[#151515] text-[#F4F4F4]"
                    : "border-red-500/40 bg-red-950/30 text-red-200"
                }`}
              >
                {status.text}
              </div>
            ) : null}

            <div className="flex flex-col items-start justify-between gap-4 pt-1 sm:flex-row sm:items-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#858585]">
                DELIVERED VIA FORMSUBMIT.CO TO {CONTACT_EMAIL}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="group inline-flex items-center gap-2 bg-[#F4F4F4] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#050505] transition-colors hover:bg-[#D6D6D6] disabled:opacity-60"
              >
                <span>{submitting ? "Sending..." : "Send Message"}</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
