import React, { useEffect, useRef, useState } from "react";
import { Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import CyberButton from "./CyberButton";
import { useToast } from "@/hooks/use-toast";
import { subscribeToBlog } from "@/lib/blogApi";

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

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile"]'
      );
      if (existingScript) {
        existingScript.addEventListener("load", renderWidget);
      } else {
        const script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.onload = renderWidget;
        document.head.appendChild(script);
      }
    }

    return () => {
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      toast({
        title: "Verification Required",
        description: "Please complete the verification challenge.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await subscribeToBlog({
        email: trimmedEmail,
        name: name.trim() || undefined,
        turnstileToken: turnstileToken || undefined,
      });

      if (!res.ok) {
        toast({
          title: "Subscription Failed",
          description: res.error || "Please try again.",
          variant: "destructive",
        });
        if (turnstileWidgetIdRef.current && window.turnstile) {
          window.turnstile.reset(turnstileWidgetIdRef.current);
          setTurnstileToken("");
        }
        return;
      }

      toast({
        title: "Check your inbox",
        description:
          res.message || "Confirm your email to receive new writeup alerts.",
      });
      setName("");
      setEmail("");
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.reset(turnstileWidgetIdRef.current);
        setTurnstileToken("");
      }
    } catch {
      toast({
        title: "Network Error",
        description: "Could not reach the subscription server. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`rounded-lg border border-cyber-green/30 bg-cyber-dark/90 p-4 backdrop-blur-sm ${className}`}
    >
      <div className="mb-2.5 flex items-center gap-2 font-mono text-sm font-semibold text-white">
        <Mail className="text-cyber-green shrink-0" size={16} />
        <span className="cyber-text-gradient">Subscribe to my blogs</span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            type="text"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            aria-label="Your name"
            className="h-9 bg-cyber-black/60 border-cyber-green/30 focus:border-cyber-green text-white font-mono text-xs sm:w-36"
          />
          <Input
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            aria-label="Email address"
            required
            className="h-9 bg-cyber-black/60 border-cyber-green/30 focus:border-cyber-green text-white font-mono text-xs flex-1"
          />
          <CyberButton
            type="submit"
            variant="default"
            size="sm"
            disabled={loading}
            className="h-9 px-4 font-mono text-xs shrink-0"
          >
            {loading ? "Sending..." : "Subscribe"}
          </CyberButton>
        </div>

        {TURNSTILE_SITE_KEY && (
          <div className="pt-1">
            <div ref={turnstileContainerRef} className="min-h-[65px]" />
            {turnstileError && (
              <p className="mt-1 text-xs font-mono text-red-400">
                {turnstileError}
              </p>
            )}
          </div>
        )}
      </form>
    </div>
  );
};

export default SubscribeSection;
