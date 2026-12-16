import React, { useEffect, useRef, useState } from "react";
import { Mail, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import AnimatedSection from "./AnimatedSection";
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
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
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

const SubscribeSection: React.FC = () => {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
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
          callback: (token) => setTurnstileToken(token),
          "expired-callback": () => setTurnstileToken(""),
          "error-callback": () => setTurnstileToken(""),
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
        title: "Almost there!",
        description:
          res.message || "Check your inbox to confirm your subscription.",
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
    <section id="subscribe" className="py-12 relative">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto">
          <AnimatedSection animation="fade-up">
            <Card className="bg-cyber-dark border-cyber-green/30">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center text-white">
                  <Mail className="mr-3 text-cyber-green" size={22} />
                  <span>Subscribe to My Blogs</span>
                  <Sparkles className="ml-2 text-cyber-blue" size={18} />
                </CardTitle>
                <p className="text-sm text-gray-300 pt-1">
                  Get notified by email as soon as I publish a new HTB/THM writeup or security research post. No spam, one-click unsubscribe anytime.
                </p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input
                      type="text"
                      name="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name (optional)"
                      aria-label="Your name"
                      className="bg-cyber-black/60 border-cyber-green/30 focus:border-cyber-green text-white"
                    />
                    <Input
                      type="email"
                      name="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-label="Email address"
                      required
                      className="bg-cyber-black/60 border-cyber-green/30 focus:border-cyber-green text-white"
                    />
                  </div>

                  {TURNSTILE_SITE_KEY && (
                    <div
                      ref={turnstileContainerRef}
                      className="min-h-[65px] flex items-center"
                    />
                  )}

                  <CyberButton
                    type="submit"
                    variant="default"
                    disabled={loading}
                    className="w-full sm:w-auto"
                  >
                    {loading ? "Subscribing..." : "Subscribe to Writeups"}
                  </CyberButton>
                </form>
              </CardContent>
            </Card>
          </AnimatedSection>
        </div>
      </div>
    </section>
  );
};

export default SubscribeSection;
