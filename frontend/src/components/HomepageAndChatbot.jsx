import React, { useState, useEffect, useRef } from "react";
import { 
  Zap, Bot, TrendingUp, Users, BarChart3, Workflow, 
  CheckCircle, ArrowRight, Menu, X, Send, Minimize2, 
  Maximize2, ChevronRight, Star, Sparkles, LogIn, UserPlus,
  Layers
} from "lucide-react";
import api from "../services/api";

export function Homepage({ onNavigateLogin, onNavigateRegister }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-indigo-400 bg-clip-text text-transparent">
              LeadPilot
            </span>
          </div>

          <div className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-300">
            <button onClick={() => scrollToSection("home")} className="hover:text-indigo-400 transition-colors">Home</button>
            <button onClick={() => scrollToSection("features")} className="hover:text-indigo-400 transition-colors">Features</button>
            <button onClick={() => scrollToSection("ai-solutions")} className="hover:text-indigo-400 transition-colors">AI Solutions</button>
            <button onClick={() => scrollToSection("pricing")} className="hover:text-indigo-400 transition-colors">Pricing</button>
            <button onClick={() => scrollToSection("about")} className="hover:text-indigo-400 transition-colors">About Us</button>
            <button onClick={() => scrollToSection("contact")} className="hover:text-indigo-400 transition-colors">Contact</button>
          </div>

          <div className="hidden md:flex items-center space-x-4">
            <button 
              onClick={onNavigateLogin}
              className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
            >
              <LogIn className="w-4 h-4" /> Login
            </button>
            <button 
              onClick={onNavigateRegister}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 hover:from-indigo-500 hover:to-violet-500 transition-all flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" /> Get Started Free
            </button>
          </div>

          <div className="md:hidden flex items-center">
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 pt-4 pb-6 space-y-3">
            <button onClick={() => scrollToSection("home")} className="block w-full text-left py-2 text-slate-300 hover:text-indigo-400 font-medium">Home</button>
            <button onClick={() => scrollToSection("features")} className="block w-full text-left py-2 text-slate-300 hover:text-indigo-400 font-medium">Features</button>
            <button onClick={() => scrollToSection("ai-solutions")} className="block w-full text-left py-2 text-slate-300 hover:text-indigo-400 font-medium">AI Solutions</button>
            <button onClick={() => scrollToSection("pricing")} className="block w-full text-left py-2 text-slate-300 hover:text-indigo-400 font-medium">Pricing</button>
            <button onClick={() => scrollToSection("about")} className="block w-full text-left py-2 text-slate-300 hover:text-indigo-400 font-medium">About Us</button>
            <button onClick={() => scrollToSection("contact")} className="block w-full text-left py-2 text-slate-300 hover:text-indigo-400 font-medium">Contact</button>
            <div className="pt-4 border-t border-slate-800 flex flex-col space-y-3">
              <button 
                onClick={onNavigateLogin}
                className="w-full py-2.5 rounded-xl border border-slate-700 text-slate-200 font-semibold text-center hover:bg-slate-800"
              >
                Login
              </button>
              <button 
                onClick={onNavigateRegister}
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-center hover:bg-indigo-500 shadow-lg shadow-indigo-600/30"
              >
                Get Started Free
              </button>
            </div>
          </div>
        )}
      </nav>

      <section id="home" className="pt-32 pb-20 md:pt-44 md:pb-32 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/15 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-[400px] h-[400px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="w-4 h-4" /> AI-Powered Sales & Lead Management SaaS
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.1]">
              Turn Every Lead Into Your <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400 bg-clip-text text-transparent">Next Customer</span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 font-normal leading-relaxed max-w-3xl mx-auto">
              Manage leads, automate sales workflows, forecast revenue, and empower your sales team with intelligent AI-powered CRM technology.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <button 
                onClick={onNavigateRegister}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold text-base shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/50 hover:scale-[1.02] transition-all flex items-center justify-center gap-3"
              >
                Get Started Free <ArrowRight className="w-5 h-5" />
              </button>
              <button 
                onClick={() => scrollToSection("features")}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold text-base hover:bg-slate-800/80 hover:border-slate-700 transition-all flex items-center justify-center gap-2"
              >
                Explore Features
              </button>
            </div>

            <div className="pt-12">
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 shadow-2xl overflow-hidden p-2 md:p-4 backdrop-blur-xl">
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800 px-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-rose-500" />
                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="text-xs font-mono text-slate-400 ml-2">app.leadpilot.ai/dashboard</span>
                  </div>
                  <div className="flex items-center space-x-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1 text-emerald-400"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Live AI Sync</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <div className="bg-slate-950/60 rounded-xl p-4 border border-slate-800/80 text-left">
                    <div className="text-slate-400 text-xs font-medium">Total Pipeline Value</div>
                    <div className="text-2xl font-bold text-white mt-1">$482,500</div>
                    <div className="text-emerald-400 text-xs mt-1 flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5" /> +18.4% this month</div>
                  </div>
                  <div className="bg-slate-950/60 rounded-xl p-4 border border-slate-800/80 text-left">
                    <div className="text-slate-400 text-xs font-medium">AI Scored Hot Leads</div>
                    <div className="text-2xl font-bold text-white mt-1">128 Leads</div>
                    <div className="text-indigo-400 text-xs mt-1">94% conversion propensity</div>
                  </div>
                  <div className="bg-slate-950/60 rounded-xl p-4 border border-slate-800/80 text-left">
                    <div className="text-slate-400 text-xs font-medium">Weighted Revenue Forecast</div>
                    <div className="text-2xl font-bold text-white mt-1">$314,200</div>
                    <div className="text-emerald-400 text-xs mt-1">Q4 targets on track</div>
                  </div>
                  <div className="bg-slate-950/60 rounded-xl p-4 border border-slate-800/80 text-left">
                    <div className="text-slate-400 text-xs font-medium">Automated Workflows</div>
                    <div className="text-2xl font-bold text-white mt-1">24 Active</div>
                    <div className="text-violet-400 text-xs mt-1">1,420 actions executed</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 bg-slate-950/60 rounded-xl p-5 border border-slate-800/80 text-left">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-sm font-semibold text-white">Sales Pipeline Kanban & Deal Velocity</h3>
                      <span className="text-xs text-indigo-400 font-mono">Real-time update</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                        <div className="text-xs font-medium text-slate-400 mb-2">New Leads (45)</div>
                        <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-xs space-y-1">
                          <div className="font-semibold text-white">Acme Corp Cloud</div>
                          <div className="text-slate-400">$24,000 • Score: 92</div>
                        </div>
                      </div>
                      <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                        <div className="text-xs font-medium text-slate-400 mb-2">Proposal Stage (18)</div>
                        <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-xs space-y-1">
                          <div className="font-semibold text-white">Apex Global SaaS</div>
                          <div className="text-slate-400">$65,000 • Score: 88</div>
                        </div>
                      </div>
                      <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800">
                        <div className="text-xs font-medium text-slate-400 mb-2">Closed Won (32)</div>
                        <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-xs space-y-1">
                          <div className="font-semibold text-white">Stellar Fintech</div>
                          <div className="text-emerald-400 font-medium">$120,000 • Won</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-950/60 rounded-xl p-5 border border-slate-800/80 text-left flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                          <Bot className="w-4 h-4 text-indigo-400" /> AI Sales Assistant
                        </h3>
                        <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-500/20 text-indigo-300 font-mono">Active</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed mb-4">
                        "Acme Corp Cloud has viewed the proposal 4 times today. Recommended action: Send closing discount incentive."
                      </p>
                    </div>
                    <button onClick={onNavigateRegister} className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors">
                      Chat with AI Assistant
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-24 bg-slate-900/50 border-t border-slate-800/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-xs font-bold tracking-widest text-indigo-400 uppercase">Powerful Capabilities</h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
              Everything Your Sales Team Needs to Scale
            </h3>
            <p className="text-slate-400 text-base">
              Built from the ground up for high-performing sales organizations requiring automation, precision, and revenue predictability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-slate-950/80 rounded-2xl p-8 border border-slate-800/80 hover:border-indigo-500/50 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-6 group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6" />
              </div>
              <h4 className="text-xl font-bold text-white mb-3">1. Lead Management</h4>
              <p className="text-slate-400 text-sm leading-relaxed">
                Capture, organize, assign, and track leads effortlessly with custom fields, tagging, and automated multi-channel ingestion.
              </p>
            </div>

            <div className="bg-slate-950/80 rounded-2xl p-8 border border-slate-800/80 hover:border-indigo-500/50 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-violet-600/15 border border-violet-500/30 flex items-center justify-center text-violet-400 mb-6 group-hover:scale-110 transition-transform">
                <Bot className="w-6 h-6" />
              </div>
              <h4 className="text-xl font-bold text-white mb-3">2. AI Sales Assistant</h4>
              <p className="text-slate-400 text-sm leading-relaxed">
                Intelligent lead scoring, predictive win probabilities, real-time sales recommendations, and automated email follow-ups.
              </p>
            </div>

            <div className="bg-slate-950/80 rounded-2xl p-8 border border-slate-800/80 hover:border-indigo-500/50 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-6 group-hover:scale-110 transition-transform">
                <Layers className="w-6 h-6" />
              </div>
              <h4 className="text-xl font-bold text-white mb-3">3. Sales Pipeline Management</h4>
              <p className="text-slate-400 text-sm leading-relaxed">
                Visual Kanban pipeline stages, deal tracking, bottleneck detection, and conversion monitoring across all sales reps.
              </p>
            </div>

            <div className="bg-slate-950/80 rounded-2xl p-8 border border-slate-800/80 hover:border-indigo-500/50 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-cyan-600/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-6 group-hover:scale-110 transition-transform">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h4 className="text-xl font-bold text-white mb-3">4. Revenue Forecasting</h4>
              <p className="text-slate-400 text-sm leading-relaxed">
                Predictive revenue analytics, weighted revenue projections, scenario analysis (Best, Expected, Worst), and snapshot history.
              </p>
            </div>

            <div className="bg-slate-950/80 rounded-2xl p-8 border border-slate-800/80 hover:border-indigo-500/50 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-amber-600/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-6 group-hover:scale-110 transition-transform">
                <Workflow className="w-6 h-6" />
              </div>
              <h4 className="text-xl font-bold text-white mb-3">5. Workflow Automation</h4>
              <p className="text-slate-400 text-sm leading-relaxed">
                Automated sales activities, task management triggers, multi-step triggers, and seamless webhook integrations.
              </p>
            </div>

            <div className="bg-slate-950/80 rounded-2xl p-8 border border-slate-800/80 hover:border-indigo-500/50 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-rose-600/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-6 group-hover:scale-110 transition-transform">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h4 className="text-xl font-bold text-white mb-3">6. Analytics and Reports</h4>
              <p className="text-slate-400 text-sm leading-relaxed">
                Sales performance dashboards, team productivity metrics, conversion analytics, and executive revenue reporting.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 bg-slate-950 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-xs font-bold tracking-widest text-indigo-400 uppercase">Seamless Workflow</h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white">How LeadPilot Works</h3>
            <p className="text-slate-400 text-base">Get up and running in minutes and transform your sales pipeline velocity.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-900/60 rounded-2xl p-8 border border-slate-800 relative">
              <div className="absolute -top-4 left-8 w-8 h-8 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-md">1</div>
              <h4 className="text-xl font-bold text-white mb-3 mt-2">Capture Your Leads</h4>
              <p className="text-slate-400 text-sm leading-relaxed">
                Import leads from forms, email, webhooks, or manual entry. LeadPilot instantly normalizes, tags, and organizes your prospect database.
              </p>
            </div>

            <div className="bg-slate-900/60 rounded-2xl p-8 border border-slate-800 relative">
              <div className="absolute -top-4 left-8 w-8 h-8 rounded-full bg-violet-600 text-white font-bold flex items-center justify-center text-sm shadow-md">2</div>
              <h4 className="text-xl font-bold text-white mb-3 mt-2">Manage and Automate Sales</h4>
              <p className="text-slate-400 text-sm leading-relaxed">
                Run automated workflows, assign tasks to sales reps, track Kanban pipeline stages, and let AI score and prioritize high-value deals.
              </p>
            </div>

            <div className="bg-slate-900/60 rounded-2xl p-8 border border-slate-800 relative">
              <div className="absolute -top-4 left-8 w-8 h-8 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm shadow-md">3</div>
              <h4 className="text-xl font-bold text-white mb-3 mt-2">Convert Leads Into Customers</h4>
              <p className="text-slate-400 text-sm leading-relaxed">
                Send professional proposals, analyze predictive revenue forecasts, close deals faster, and scale your business revenue effortlessly.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="ai-solutions" className="py-24 bg-gradient-to-b from-slate-950 to-slate-900 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-semibold">
                <Sparkles className="w-4 h-4" /> Advanced Intelligence
              </div>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                Supercharge Your Sales Team with Native AI Solutions
              </h3>
              <p className="text-slate-300 text-base leading-relaxed">
                LeadPilot integrates cutting-edge machine learning models directly into your daily CRM workflow, eliminating guesswork and driving predictable deal closures.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5"><CheckCircle className="w-4 h-4" /></div>
                  <div>
                    <h4 className="text-white font-semibold text-sm">AI Sales Assistant</h4>
                    <p className="text-slate-400 text-xs">Always-on copilot providing contextual answers and deal strategy guidance.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5"><CheckCircle className="w-4 h-4" /></div>
                  <div>
                    <h4 className="text-white font-semibold text-sm">AI Lead Scoring</h4>
                    <p className="text-slate-400 text-xs">Dynamic scoring algorithm identifying highest propensity buyers instantly.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5"><CheckCircle className="w-4 h-4" /></div>
                  <div>
                    <h4 className="text-white font-semibold text-sm">AI Revenue Forecasting & Predictive Insights</h4>
                    <p className="text-slate-400 text-xs">Accurate revenue projections based on historical win rates and deal velocity.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5"><CheckCircle className="w-4 h-4" /></div>
                  <div>
                    <h4 className="text-white font-semibold text-sm">Intelligent Next-Action Recommendations</h4>
                    <p className="text-slate-400 text-xs">Automated reminders and tailored email draft generation for every lead.</p>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <button 
                  onClick={onNavigateRegister}
                  className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2"
                >
                  Explore AI Capabilities <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-slate-950 rounded-2xl p-6 border border-slate-800 shadow-2xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/20 flex items-center justify-center text-indigo-400">
                    <Bot className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-white font-bold text-sm">LeadPilot AI Intelligence Hub</h4>
                    <p className="text-slate-400 text-xs">Real-time pipeline health check</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-mono">Operational</span>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Overall Lead Qualification Accuracy</span>
                    <span className="text-emerald-400 font-bold">96.8%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                    <div className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-full w-[96.8%]" />
                  </div>
                </div>

                <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-slate-300">Top Sales Recommendation</div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    "Follow up with 14 stagnant leads in the proposal stage. Historical data shows contacting them within 48 hours increases conversion by 34%."
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <div className="text-slate-400 text-[11px]">Average Deal Cycle</div>
                    <div className="text-white font-bold text-lg mt-0.5">14.2 Days</div>
                  </div>
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <div className="text-slate-400 text-[11px]">Forecast Precision</div>
                    <div className="text-emerald-400 font-bold text-lg mt-0.5">94.1%</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-slate-950 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <div className="bg-slate-900/60 p-8 rounded-2xl border border-slate-800/80">
              <div className="text-3xl sm:text-5xl font-extrabold text-white mb-2">99.9%</div>
              <div className="text-slate-400 text-sm font-medium">Platform Uptime</div>
            </div>
            <div className="bg-slate-900/60 p-8 rounded-2xl border border-slate-800/80">
              <div className="text-3xl sm:text-5xl font-extrabold text-indigo-400 mb-2">&lt; 100ms</div>
              <div className="text-slate-400 text-sm font-medium">API Response Time</div>
            </div>
            <div className="bg-slate-900/60 p-8 rounded-2xl border border-slate-800/80">
              <div className="text-3xl sm:text-5xl font-extrabold text-emerald-400 mb-2">3.4x</div>
              <div className="text-slate-400 text-sm font-medium">Pipeline Velocity Increase</div>
            </div>
            <div className="bg-slate-900/60 p-8 rounded-2xl border border-slate-800/80">
              <div className="text-3xl sm:text-5xl font-extrabold text-violet-400 mb-2">256-bit</div>
              <div className="text-slate-400 text-sm font-medium">Enterprise Security Encryption</div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 bg-slate-900/40 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-xs font-bold tracking-widest text-indigo-400 uppercase">Trusted Feedback</h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white">Loved by High-Growth Sales Teams</h3>
            <p className="text-slate-400 text-base">Here is what demo users and early adopters say about LeadPilot SaaS.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-950/80 rounded-2xl p-8 border border-slate-800 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex text-amber-400 space-x-1">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">
                  "LeadPilot transformed our outbound sales pipeline. The AI lead scoring accurately points our reps to hot prospects every morning."
                </p>
              </div>
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <div className="font-semibold text-white text-sm">Sarah Jenkins</div>
                <div className="text-slate-400 text-xs">VP of Sales, CloudScale Inc. (Demo User)</div>
              </div>
            </div>

            <div className="bg-slate-950/80 rounded-2xl p-8 border border-slate-800 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex text-amber-400 space-x-1">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">
                  "The revenue forecasting and Kanban pipeline management are world-class. It gives our executive team clear predictability."
                </p>
              </div>
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <div className="font-semibold text-white text-sm">Marcus Vance</div>
                <div className="text-slate-400 text-xs">Revenue Operations Lead, Apex Solutions</div>
              </div>
            </div>

            <div className="bg-slate-950/80 rounded-2xl p-8 border border-slate-800 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex text-amber-400 space-x-1">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">
                  "Workflow automation saves our team 15+ hours every week on manual tasks. Setting it up took less than 10 minutes."
                </p>
              </div>
              <div className="pt-6 border-t border-slate-800/80 mt-6">
                <div className="font-semibold text-white text-sm">Elena Rostova</div>
                <div className="text-slate-400 text-xs">Sales Director, Fintech Global</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="py-24 bg-slate-950 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-xs font-bold tracking-widest text-indigo-400 uppercase">Transparent Pricing</h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white">Plans Built for Every Stage of Growth</h3>
            <p className="text-slate-400 text-base">Start free and scale as your sales organization expands.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-900/50 rounded-2xl p-8 border border-slate-800 flex flex-col justify-between">
              <div>
                <div className="text-sm font-bold text-indigo-400 uppercase tracking-wide">Starter</div>
                <div className="text-4xl font-extrabold text-white my-4">$0 <span className="text-sm text-slate-400 font-normal">/ month</span></div>
                <p className="text-slate-400 text-xs mb-6">Essential lead management for solo founders and startups.</p>
                <ul className="space-y-3 text-sm text-slate-300 mb-8">
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Up to 500 Leads</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Kanban Sales Pipeline</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Basic AI Lead Scoring</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> 1 Team Member</li>
                </ul>
              </div>
              <button onClick={onNavigateRegister} className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors">
                Get Started Free
              </button>
            </div>

            <div className="bg-slate-900 rounded-2xl p-8 border-2 border-indigo-500 relative flex flex-col justify-between shadow-xl shadow-indigo-600/10">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-indigo-600 text-white text-[11px] font-bold uppercase tracking-wider rounded-full">
                Most Popular
              </div>
              <div>
                <div className="text-sm font-bold text-indigo-400 uppercase tracking-wide">Professional</div>
                <div className="text-4xl font-extrabold text-white my-4">$49 <span className="text-sm text-slate-400 font-normal">/ month</span></div>
                <p className="text-slate-400 text-xs mb-6">Advanced AI automation and revenue forecasting for growing teams.</p>
                <ul className="space-y-3 text-sm text-slate-300 mb-8">
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Unlimited Leads & Contacts</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Advanced AI Sales Assistant</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Revenue Forecasting & Scenarios</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Workflow Automation Triggers</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Up to 10 Team Members</li>
                </ul>
              </div>
              <button onClick={onNavigateRegister} className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors shadow-lg shadow-indigo-600/30">
                Start Free Trial
              </button>
            </div>

            <div className="bg-slate-900/50 rounded-2xl p-8 border border-slate-800 flex flex-col justify-between">
              <div>
                <div className="text-sm font-bold text-indigo-400 uppercase tracking-wide">Enterprise</div>
                <div className="text-4xl font-extrabold text-white my-4">$199 <span className="text-sm text-slate-400 font-normal">/ month</span></div>
                <p className="text-slate-400 text-xs mb-6">Dedicated infrastructure and custom security for large organizations.</p>
                <ul className="space-y-3 text-sm text-slate-300 mb-8">
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Unlimited Team Members</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Custom AI Model Training</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Dedicated Account Manager</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> SSO & Audit Logs</li>
                </ul>
              </div>
              <button onClick={onNavigateRegister} className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors">
                Contact Sales
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="py-24 bg-slate-900/40 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h2 className="text-xs font-bold tracking-widest text-indigo-400 uppercase">About LeadPilot</h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white">Empowering Sales Teams Through Artificial Intelligence</h3>
            <p className="text-slate-300 text-base leading-relaxed">
              Founded by veteran sales leaders and AI engineers, LeadPilot is on a mission to eliminate administrative friction in sales pipelines. We believe that sales professionals should spend their time building relationships and closing deals—not updating spreadsheets.
            </p>
          </div>
        </div>
      </section>

      <section className="py-24 bg-slate-950 border-t border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-xs font-bold tracking-widest text-indigo-400 uppercase">Got Questions?</h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white">Frequently Asked Questions</h3>
          </div>

          <div className="space-y-4">
            {[
              {
                q: "What is LeadPilot?",
                a: "LeadPilot is an AI-powered sales and lead management SaaS platform designed to capture, organize, score, and convert leads with intelligent automation and revenue forecasting."
              },
              {
                q: "How does AI-powered lead scoring work?",
                a: "Our multi-factor predictive model analyzes company profile data, task engagement frequency, deal values, and past conversion history to assign a 0-100 score and classify leads as HOT, WARM, or COLD."
              },
              {
                q: "Can I manage my entire sales pipeline?",
                a: "Yes! LeadPilot provides a visual Kanban pipeline with customizable stages, deal tracking, and conversion monitoring."
              },
              {
                q: "Does LeadPilot support sales forecasting?",
                a: "Yes, LeadPilot features predictive revenue analytics, weighted revenue projections, scenario analysis (Best, Expected, Worst), and snapshot history."
              },
              {
                q: "Can multiple team members use LeadPilot?",
                a: "Absolutely. LeadPilot supports multi-tenant organization structures with role-based access control (Admin, Sales Rep, Viewer)."
              },
              {
                q: "Is LeadPilot suitable for growing businesses?",
                a: "Yes, our flexible subscription tiers scale from solo startups to enterprise sales teams with robust security and workflow automation."
              }
            ].map((faq, index) => (
              <div key={index} className="bg-slate-900/60 rounded-xl border border-slate-800 overflow-hidden">
                <button 
                  onClick={() => toggleFaq(index)}
                  className="w-full px-6 py-4 text-left font-semibold text-white flex justify-between items-center hover:bg-slate-900 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronRight className={`w-5 h-5 text-indigo-400 transition-transform ${openFaq === index ? "rotate-90" : ""}`} />
                </button>
                {openFaq === index && (
                  <div className="px-6 pb-4 text-slate-400 text-sm leading-relaxed border-t border-slate-800/50 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="py-24 bg-slate-900/50 border-t border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-xs font-bold tracking-widest text-indigo-400 uppercase">Get in Touch</h2>
          <h3 className="text-3xl font-extrabold text-white">Ready to Transform Your Sales Pipeline?</h3>
          <p className="text-slate-400 text-base max-w-2xl mx-auto">
            Join thousands of sales professionals closing more deals with LeadPilot AI.
          </p>
          <div className="pt-4 flex justify-center gap-4">
            <button 
              onClick={onNavigateRegister}
              className="px-8 py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold shadow-lg shadow-indigo-600/30 hover:scale-105 transition-all"
            >
              Get Started Free
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-slate-950 border-t border-slate-800 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                  <Zap className="w-5 h-5" />
                </div>
                <span className="text-xl font-bold text-white">LeadPilot</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                AI-Powered Sales & Lead Management SaaS. Turn every lead into your next customer.
              </p>
            </div>

            <div>
              <h4 className="text-white font-semibold text-sm mb-4">Product</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li><button onClick={() => scrollToSection("features")} className="hover:text-indigo-400">Features</button></li>
                <li><button onClick={() => scrollToSection("ai-solutions")} className="hover:text-indigo-400">AI Solutions</button></li>
                <li><button onClick={() => scrollToSection("pricing")} className="hover:text-indigo-400">Pricing</button></li>
                <li><button onClick={onNavigateRegister} className="hover:text-indigo-400">Get Started</button></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold text-sm mb-4">Company</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li><button onClick={() => scrollToSection("about")} className="hover:text-indigo-400">About Us</button></li>
                <li><button onClick={() => scrollToSection("contact")} className="hover:text-indigo-400">Contact</button></li>
                <li><button onClick={onNavigateLogin} className="hover:text-indigo-400">Login</button></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold text-sm mb-4">Legal & Compliance</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li><span className="hover:text-indigo-400 cursor-pointer">Privacy Policy</span></li>
                <li><span className="hover:text-indigo-400 cursor-pointer">Terms and Conditions</span></li>
                <li><span className="hover:text-indigo-400 cursor-pointer">Security Overview</span></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500">
            <div>© {new Date().getFullYear()} LeadPilot, Inc. All rights reserved.</div>
            <div className="mt-4 sm:mt-0 flex space-x-6">
              <span>Secure Multi-Tenant SaaS</span>
              <span>Encrypted Data</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AiChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [inputMessage, setInputMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I am LeadPilot AI Assistant. I can help you manage leads, understand your sales pipeline, analyze revenue forecasts, and navigate LeadPilot. How can I help you today?",
      timestamp: new Date()
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const messagesEndRef = useRef(null);

  const quickSuggestions = [
    "How do I manage leads?",
    "Explain my sales pipeline.",
    "How does AI lead scoring work?",
    "How can I forecast revenue?",
    "Show me how to create a task.",
    "How do I generate sales reports?"
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen && !isMinimized) {
      scrollToBottom();
    }
  }, [messages, isOpen, isMinimized]);

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputMessage;
    if (!text || !text.trim()) return;

    const userMsg = { role: "user", content: text.trim(), timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputMessage("");
    setLoading(true);

    try {
      const res = await api.post("/ai/chatbot/message", {
        message: text.trim(),
        conversationId
      });

      if (res.data?.success) {
        if (res.data.conversationId && !conversationId) {
          setConversationId(res.data.conversationId);
        }
        const botMsg = {
          role: "assistant",
          content: res.data.reply || "I have processed your request. Let me know if you need anything else regarding your sales pipeline or leads.",
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMsg]);
      } else {
        throw new Error(res.data?.message || "Failed to get response");
      }
    } catch (err) {
      console.error("Chatbot error:", err);
      const fallbackReplies = {
        "how do i manage leads?": "You can manage your leads from the Leads section in the sidebar. You can capture, filter, assign, and update lead statuses or trigger AI predictive scoring.",
        "explain my sales pipeline.": "The Sales Pipeline module provides a visual Kanban board where you can drag and drop deals across stages (New, Contacted, Proposal, Negotiation, Closed Won/Lost) and track expected deal values.",
        "how does ai lead scoring work?": "LeadPilot AI analyzes profile completeness, task engagement, deal size, and communication recency to calculate a 0-100 score classifying leads into HOT, WARM, or COLD.",
        "how can i forecast revenue?": "Navigate to Revenue Forecast to view weighted probability revenue analytics, monthly/quarterly projections, and scenario analyses (Best, Expected, Worst).",
        "show me how to create a task.": "Go to the Tasks module from the sidebar and click New Task to assign activities with due dates and related leads.",
        "how do i generate sales reports?": "Access the Analytics module to view conversion rates, team performance metrics, and revenue analytics.",
        "how can i assign a lead to a sales representative?": "Open the lead, select the assignment option in lead details, choose an available sales representative from your team, and save.",
        "what is the difference between hot, warm, and cold leads?": "HOT leads (75-100) are high engagement and ready to close; WARM leads (50-74) have active interest and ongoing discussions; COLD leads (<50) have low engagement and require nurturing.",
        "how can i improve my sales conversion rate?": "Improve conversion by prioritizing HOT leads, scheduling timely follow-ups using tasks, tracking Kanban pipeline stages closely, and reviewing sales analytics reports.",
        "summarize my organization's current crm performance.": "Your CRM performance summary includes active leads, high-priority accounts, pending follow-ups, and pipeline value metrics. Check your Analytics dashboard for detailed charts."
      };

      const lower = text.trim().toLowerCase();
      let fallbackText = "I am LeadPilot AI Assistant. You can manage your leads, track deals in the pipeline, check revenue forecasts, or create tasks from your dashboard.";
      for (const [key, val] of Object.entries(fallbackReplies)) {
        if (lower.includes(key.replace("?", ""))) {
          fallbackText = val;
          break;
        }
      }

      setMessages(prev => [
        ...prev,
        { role: "assistant", content: fallbackText, timestamp: new Date() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-2xl flex items-center justify-center hover:scale-110 hover:shadow-indigo-600/50 transition-all group"
          title="Open LeadPilot AI Assistant"
        >
          <Bot className="w-7 h-7 group-hover:rotate-12 transition-transform" />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-950 animate-pulse" />
        </button>
      )}

      {isOpen && (
        <div className={`w-[360px] sm:w-[400px] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col transition-all overflow-hidden ${isMinimized ? "h-16" : "h-[580px]"}`}>
          <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">LeadPilot AI Assistant</h4>
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Online & Ready
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button 
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title={isMinimized ? "Expand" : "Minimize"}
              >
                {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-950/50">
                {messages.map((msg, idx) => (
                  <div key={idx} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
                    <div className={`max-w-[85%] px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      msg.role === "user" 
                        ? "bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-600/20" 
                        : "bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/60"
                    }`}>
                      {msg.content}
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1 px-1">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                ))}

                {loading && (
                  <div className="flex items-start">
                    <div className="bg-slate-800 border border-slate-700/60 px-4 py-3 rounded-2xl rounded-bl-none text-slate-400 text-xs flex items-center space-x-2">
                      <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" />
                      <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.2s]" />
                      <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.4s]" />
                      <span className="ml-1">LeadPilot AI is thinking...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {messages.length <= 2 && (
                <div className="px-3 py-2 bg-slate-900 border-t border-slate-800 overflow-x-auto flex space-x-2 scrollbar-none">
                  {quickSuggestions.map((suggestion, sIdx) => (
                    <button
                      key={sIdx}
                      onClick={() => handleSendMessage(suggestion)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded-full text-[11px] whitespace-nowrap border border-slate-700/80 transition-colors shrink-0"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}

              <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center space-x-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask LeadPilot AI anything..."
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={loading || !inputMessage.trim()}
                  className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white transition-colors shadow-md shadow-indigo-600/30"
                  title="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
