import React, { useEffect, useRef, useState } from "react";
import { Mail, ShieldCheck, Terminal } from "lucide-react";
import { Input } from "@/components/ui/input";
import CyberButton from "./CyberButton";
import { useToast } from "@/hooks/use-toast";
import { subscribeToBlog } from "@/lib/blogApi";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: "dark" | "light" | "auto";
          size?: "normal" | "compact" | "flexible";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: (errorCode?: string) => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as
  | string
  | undefined;

interface SubscribeSectionProps {
  className?: string;
}

const SubscribeSection: React.FC<SubscribeSectionProps> = ({ className = "" }) => {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileError, setTurnstileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;

    const renderWidget = () => {
      if (
        !window.turnstile ||
        !turnstileContainerRef.current ||
        turnstileWidgetIdRef.current
      ) {
        return;
      }
      turnstileWidgetIdRef.current = window.turnstile.render(
        turnstileContainerRef.current,
        {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "dark",
          size: "normal",
          callback: (token) => {
            setTurnstileToken(token);
            setTurnstileError(null);
          },
          "expired-callback": () => setTurnstileToken(""),
          "error-callback": (code?: string) => {
            setTurnstileToken("");
            console.error("Turnstile verification error:", code);
            setTurnstileError(
              import.meta.env.DEV && code
                ? `Verification failed to load (dev code: ${code}).`
                : "Verification failed to load. Please refresh and try again."
            );
          },
        }
      );
    };

    const handleScriptError = () => {
      setTurnstileError(
        "Verification failed to load. Please refresh and try again."
      );
    };

    let attachedScript: HTMLScriptElement | null = null;

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile"]'
      );
      if (existingScript) {
        attachedScript = existingScript;
        existingScript.addEventListener("load", renderWidget);
        existingScript.addEventListener("error", handleScriptError);
      } else {
        const script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.addEventListener("load", renderWidget);
        script.addEventListener("error", handleScriptError);
        document.head.appendChild(script);
        attachedScript = script;
      }
    }

    return () => {
      if (attachedScript) {
        attachedScript.removeEventListener("load", renderWidget);
        attachedScript.removeEventListener("error", handleScriptError);
      }
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
    };
  }, []);

  const validateForm = () => {
    if (!name.trim()) {
      return {
        isValid: false,
        message: "🙃 Hey there! Don't forget to tell us your name.",
      };
    }
    if (!email.trim()) {
      return {
        isValid: false,
        message: "📧 Oops! We need your email to send writeup alerts.",
      };
    }
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailPattern.test(email.trim())) {
      return {
        isValid: false,
        message: "🤔 Hmm... That doesn't look like a valid email address.",
      };
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      return {
        isValid: false,
        message: "🛡️ Almost there! Please complete the verification challenge.",
      };
    }
    return { isValid: true, message: "" };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = validateForm();
    if (!validation.isValid) {
      toast({
        title: "Form Error",
        description: validation.message,
        variant: "destructive",
      });
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    setLoading(true);
    try {
      const res = await subscribeToBlog({
        email: trimmedEmail,
        name: trimmedName,
        turnstileToken: turnstileToken || undefined,
      });

      if (!res.ok) {
        toast({
          title: "😕 Uh-oh! Subscription failed.",
          description: res.error || "Please try again later.",
          variant: "destructive",
        });
        if (turnstileWidgetIdRef.current && window.turnstile) {
          window.turnstile.reset(turnstileWidgetIdRef.current);
          setTurnstileToken("");
        }
        return;
      }

      toast({
        title: "🎉 Woohoo! Check your inbox!",
        description:
          res.message || "Confirm your email to receive new writeup alerts.",
        variant: "default",
      });
      setName("");
      setEmail("");
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken("");
      }
    } catch {
      toast({
        title: "😕 Uh-oh! Something went wrong.",
        description: "Could not reach the subscription server. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={cn(
        "cyber-card card-green border-cyber-green/25 hover:border-cyber-green/50 transition-all duration-300 relative overflow-hidden",
        className
      )}
    >
      {/* Top terminal bar */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-cyber-green/15">
        <div className="flex items-center gap-2 font-mono text-xs text-cyber-green/80">
          <Terminal size={14} className="shrink-0" />
          <span>~/blog/subscribe --alerts</span>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-cyber-green/90 bg-cyber-black/60 border border-cyber-green/20 px-2 py-0.5 rounded">
          <span className="h-1.5 w-1.5 rounded-full bg-cyber-green animate-pulse" />
          WRITEUP_FEED
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2 mb-1">
            <Mail className="text-cyber-green shrink-0" size={20} />
            <span className="cyber-text-gradient">Subscribe to my blogs</span>
          </h3>
          <p className="text-sm text-gray-300">
            Get notified when new Hack The Box, TryHackMe, and vulnerability research writeups drop.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label
              htmlFor="subscribe-name"
              className="block text-xs font-mono mb-1.5 text-gray-300"
            >
              Name
            </label>
            <Input
              id="subscribe-name"
              type="text"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="bg-cyber-black border-cyber-green/30 focus:border-cyber-green font-mono text-sm"
            />
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="subscribe-email"
              className="block text-xs font-mono mb-1.5 text-gray-300"
            >
              Email
            </label>
            <Input
              id="subscribe-email"
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="bg-cyber-black border-cyber-green/30 focus:border-cyber-green font-mono text-sm"
            />
          </div>

          <div className="sm:col-span-3">
            <CyberButton
              type="submit"
              variant="default"
              disabled={loading}
              className="w-full font-mono text-sm"
            >
              {loading ? "Sending..." : "Subscribe"}
            </CyberButton>
          </div>
        </div>

        {TURNSTILE_SITE_KEY && (
          <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div ref={turnstileContainerRef} className="min-h-[65px]" />
              {turnstileError && (
                <p className="mt-1 text-xs font-mono text-red-400">
                  {turnstileError}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-gray-400">
              <ShieldCheck size={14} className="text-cyber-green shrink-0" />
              <span>Protected by Cloudflare Turnstile</span>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

export default SubscribeSection;
