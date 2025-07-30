import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, Lightbulb, Zap, ChevronDown, Play, Pause, Moon, Sun } from "lucide-react"

const words = ["innovation", "creativity", "breakthrough", "inspiration", "discovery"]

export default function LandingPage() {
  const [currentWord, setCurrentWord] = useState("")
  const [wordIndex, setWordIndex] = useState(0)
  const [charIndex, setCharIndex] = useState(0)
  const [isDeleting, setIsDeleting] = useState(false)
  const [activeConnections, setActiveConnections] = useState<number[]>([])
  const [isPlaying, setIsPlaying] = useState(true)
  const [darkMode, setDarkMode] = useState(true) // Dark mode as default

  useEffect(() => {
    if (!isPlaying) return

    const timeout = setTimeout(
      () => {
        const currentFullWord = words[wordIndex]

        if (!isDeleting) {
          if (charIndex < currentFullWord.length) {
            setCurrentWord(currentFullWord.slice(0, charIndex + 1))
            setCharIndex(charIndex + 1)

            // Activate connections based on progress
            const progress = (charIndex + 1) / currentFullWord.length
            const connectionsToShow = Math.floor(progress * 6)
            setActiveConnections(Array.from({ length: connectionsToShow }, (_, i) => i))
          } else {
            setTimeout(() => setIsDeleting(true), 2000)
          }
        } else {
          if (charIndex > 0) {
            setCurrentWord(currentFullWord.slice(0, charIndex - 1))
            setCharIndex(charIndex - 1)
            setActiveConnections([])
          } else {
            setIsDeleting(false)
            setWordIndex((wordIndex + 1) % words.length)
          }
        }
      },
      isDeleting ? 50 : 100,
    )

    return () => clearTimeout(timeout)
  }, [charIndex, isDeleting, wordIndex, isPlaying])

  const toggleAnimation = () => {
    setIsPlaying(!isPlaying)
  }

  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
  }

  return (
    <div
      className={`min-h-screen transition-all duration-500 ${
        darkMode ? "bg-gradient-to-br from-slate-900 via-indigo-900 to-purple-900" : "bg-white"
      }`}
    >
      {/* Animated background elements */}
      {darkMode && (
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-cyan-400/20 to-blue-500/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-purple-400/20 to-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000" />
          <div className="absolute top-3/4 left-3/4 w-64 h-64 bg-gradient-to-r from-emerald-400/20 to-teal-500/20 rounded-full blur-3xl animate-pulse delay-2000" />
          <div className="absolute bottom-1/2 left-1/2 w-80 h-80 bg-gradient-to-r from-orange-400/15 to-yellow-500/15 rounded-full blur-3xl animate-pulse delay-3000" />
        </div>
      )}

      {/* Navigation */}
      <nav
        className={`fixed top-0 w-full z-50 backdrop-blur-xl border-b transition-all duration-500 ${
          darkMode
            ? "bg-slate-900/90 border-purple-500/30 shadow-lg shadow-purple-500/10"
            : "bg-white/90 border-rose-200/50 shadow-lg shadow-rose-500/5"
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="relative group">
                <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/25 group-hover:shadow-purple-500/40 transition-all duration-300">
                  <Lightbulb className="w-5 h-5 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-orange-400 to-yellow-400 rounded-full animate-pulse shadow-lg shadow-orange-400/50" />
              </div>
              <span
                className={`text-xl font-bold bg-gradient-to-r from-cyan-600 via-purple-600 to-pink-600 bg-clip-text text-transparent`}
              >
                TypingBulb
              </span>
            </div>

            <div className="hidden md:flex items-center space-x-8">
              <a
                href="#features"
                className={`transition-all duration-300 hover:scale-105 font-medium ${
                  darkMode
                    ? "text-slate-300 hover:text-cyan-400 hover:drop-shadow-sm"
                    : "text-slate-600 hover:text-purple-600"
                }`}
              >
                Features
              </a>
              <button
                onClick={toggleDarkMode}
                className={`rounded-full p-3 transition-all duration-300 hover:scale-110 ${
                  darkMode ? "hover:bg-slate-800 text-slate-300" : "hover:bg-purple-100 text-purple-600"
                }`}
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <Link
                to="/app"
                className={`rounded-full transition-all duration-300 hover:scale-105 px-4 py-2 border ${
                  darkMode
                    ? "bg-transparent border-purple-500/50 text-purple-300 hover:bg-purple-900/50 hover:text-purple-200 hover:border-purple-400 hover:shadow-lg hover:shadow-purple-500/20"
                    : "bg-transparent border-purple-300 text-purple-600 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-500"
                }`}
              >
                Sign In
              </Link>
              <Link
                to="/app"
                className="rounded-full bg-gradient-to-r from-cyan-600 via-purple-600 to-pink-600 hover:from-cyan-500 hover:via-purple-500 hover:to-pink-500 shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-105 transition-all duration-300 px-4 py-2 text-white">
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 relative">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <div
              className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium mb-8 transition-all duration-300 hover:scale-105 ${
                darkMode
                  ? "bg-gradient-to-r from-cyan-900/50 to-purple-900/50 text-cyan-300 border border-cyan-500/30 shadow-lg shadow-cyan-500/20"
                  : "bg-gradient-to-r from-orange-100 to-rose-100 text-purple-700 border border-rose-200"
              }`}
            >
              <Zap className="w-4 h-4 mr-2" />
              Transform your thinking process
            </div>

            <h1
              className={`text-5xl md:text-7xl font-black mb-6 leading-tight transition-colors duration-300 ${
                darkMode ? "text-white drop-shadow-sm" : "text-slate-900"
              }`}
            >
              See Your Ideas, Lit Up.
            </h1>

            <p
              className={`text-xl max-w-3xl mx-auto mb-12 leading-relaxed transition-colors duration-300 ${
                darkMode ? "text-slate-300" : "text-slate-600"
              }`}
            >
              Typing Bulb is a new kind of tool that connects what you write to a visual map of your thoughts. Just type, and watch your ideas light up and show you the path.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <Link
                to="/app"
                className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-cyan-600 via-purple-600 to-pink-600 hover:from-cyan-500 hover:via-purple-500 hover:to-pink-500 px-8 py-4 text-lg shadow-xl shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-105 transition-all duration-300 text-white"
              >
                Start Creating
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
              <button
                className={`inline-flex items-center justify-center rounded-full px-8 py-4 text-lg transition-all duration-300 hover:scale-105 border ${
                  darkMode
                    ? "bg-transparent border-purple-500/50 text-purple-300 hover:bg-purple-900/50 hover:text-purple-200 hover:border-purple-400 hover:shadow-lg hover:shadow-purple-500/20"
                    : "bg-transparent border-purple-300 text-purple-600 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-500"
                }`}
              >
                Watch Demo
              </button>
            </div>
          </div>

          {/* Interactive Demo */}
          <div className="max-w-5xl mx-auto">
            <div
              className={`rounded-3xl shadow-2xl border overflow-hidden transition-all duration-500 hover:scale-[1.02] ${
                darkMode
                  ? "bg-slate-800/70 backdrop-blur-xl shadow-purple-500/20 border-purple-500/30"
                  : "bg-white backdrop-blur-sm shadow-lg border-gray-200"
              }`}
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3
                    className={`text-lg font-semibold transition-colors duration-300 ${
                      darkMode ? "text-white" : "text-slate-900"
                    }`}
                  >
                    Live Demo
                  </h3>
                  <button
                    onClick={toggleAnimation}
                    className={`rounded-full transition-all duration-300 hover:scale-110 p-2 ${
                      darkMode ? "hover:bg-slate-700 text-slate-300" : "hover:bg-purple-100 text-purple-600"
                    }`}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-8 items-center">
                  {/* Input Side */}
                  <div className="space-y-6">
                    <div
                      className={`rounded-2xl p-6 transition-all duration-300 hover:scale-105 ${
                        darkMode
                          ? "bg-slate-700/70 backdrop-blur-sm border border-purple-400/40"
                          : "bg-gray-50 border border-gray-200"
                      }`}
                    >
                      <label
                        className={`block text-sm font-medium mb-3 transition-colors duration-300 ${
                          darkMode ? "text-slate-300" : "text-slate-700"
                        }`}
                      >
                        Type your idea...
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={currentWord}
                          readOnly
                          className={`w-full text-2xl font-bold bg-transparent border-none outline-none transition-colors duration-300 ${
                            darkMode ? "text-white" : "text-slate-900"
                          }`}
                          placeholder="Start typing..."
                        />
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-gradient-to-b from-cyan-500 to-purple-500 animate-pulse shadow-lg shadow-purple-500/50" />
                      </div>
                    </div>

                    <div className="text-center">
                      <ChevronDown
                        className={`w-6 h-6 mx-auto animate-bounce transition-colors duration-300 ${
                          darkMode ? "text-purple-400" : "text-purple-500"
                        }`}
                      />
                      <p
                        className={`text-sm mt-2 transition-colors duration-300 ${
                          darkMode ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        Watch connections form →
                      </p>
                    </div>
                  </div>

                  {/* Visualization Side */}
                  <div
                    className={`rounded-2xl p-6 h-80 transition-all duration-300 ${
                      darkMode
                        ? "bg-gradient-to-br from-slate-800/80 to-purple-900/40 backdrop-blur-sm border border-purple-500/40"
                        : "bg-gray-50 border border-gray-200"
                    }`}
                  >
                    <svg className="w-full h-full" viewBox="0 0 400 300">
                      <defs>
                        <radialGradient id="cyanNodeGradient" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#06B6D4" />
                          <stop offset="100%" stopColor="#0891B2" />
                        </radialGradient>
                        <radialGradient id="purpleNodeGradient" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#A855F7" />
                          <stop offset="100%" stopColor="#7C3AED" />
                        </radialGradient>
                        <radialGradient id="pinkNodeGradient" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#EC4899" />
                          <stop offset="100%" stopColor="#DB2777" />
                        </radialGradient>
                        <radialGradient id="orangeNodeGradient" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#F97316" />
                          <stop offset="100%" stopColor="#EA580C" />
                        </radialGradient>
                        <radialGradient id="emeraldNodeGradient" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#10B981" />
                          <stop offset="100%" stopColor="#059669" />
                        </radialGradient>
                        <radialGradient id="centralNodeGradient" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#8B5CF6" />
                          <stop offset="100%" stopColor="#7C3AED" />
                        </radialGradient>
                        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                          <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                          <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                        <filter id="strongGlow" x="-50%" y="-50%" width="200%" height="200%">
                          <feGaussianBlur stdDeviation="6" result="coloredBlur" />
                          <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>

                      {/* Connections */}
                      {[
                        { from: [200, 150], to: [120, 80], id: 0, color: "#06B6D4" },
                        { from: [200, 150], to: [280, 80], id: 1, color: "#A855F7" },
                        { from: [200, 150], to: [320, 180], id: 2, color: "#EC4899" },
                        { from: [200, 150], to: [280, 220], id: 3, color: "#F97316" },
                        { from: [200, 150], to: [120, 220], id: 4, color: "#10B981" },
                        { from: [200, 150], to: [80, 180], id: 5, color: "#8B5CF6" },
                      ].map((connection) => (
                        <line
                          key={connection.id}
                          x1={connection.from[0]}
                          y1={connection.from[1]}
                          x2={connection.to[0]}
                          y2={connection.to[1]}
                          stroke={
                            activeConnections.includes(connection.id)
                              ? connection.color
                              : darkMode
                                ? "#475569"
                                : "#CBD5E1"
                          }
                          strokeWidth={activeConnections.includes(connection.id) ? "3" : "2"}
                          className="transition-all duration-500"
                          opacity={activeConnections.includes(connection.id) ? "1" : "0.3"}
                          filter={activeConnections.includes(connection.id) ? "url(#glow)" : "none"}
                        />
                      ))}

                      {/* Central Node */}
                      <circle
                        cx="200"
                        cy="150"
                        r="22"
                        fill="url(#centralNodeGradient)"
                        filter="url(#strongGlow)"
                        className="drop-shadow-2xl animate-pulse"
                      />
                      <text x="200" y="155" textAnchor="middle" className="fill-white text-xs font-bold drop-shadow-sm">
                        Core
                      </text>

                      {/* Surrounding Nodes */}
                      {[
                        { x: 120, y: 80, label: "Ideas", id: 0, gradient: "url(#cyanNodeGradient)" },
                        { x: 280, y: 80, label: "Logic", id: 1, gradient: "url(#purpleNodeGradient)" },
                        { x: 320, y: 180, label: "Flow", id: 2, gradient: "url(#pinkNodeGradient)" },
                        { x: 280, y: 220, label: "Links", id: 3, gradient: "url(#orangeNodeGradient)" },
                        { x: 120, y: 220, label: "Spark", id: 4, gradient: "url(#emeraldNodeGradient)" },
                        { x: 80, y: 180, label: "Mind", id: 5, gradient: "url(#purpleNodeGradient)" },
                      ].map((node) => (
                        <g key={node.id}>
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r="18"
                            fill={
                              activeConnections.includes(node.id) ? node.gradient : darkMode ? "#475569" : "#E2E8F0"
                            }
                            className="transition-all duration-500"
                            filter={activeConnections.includes(node.id) ? "url(#strongGlow)" : "none"}
                          />
                          <text
                            x={node.x}
                            y={node.y + 4}
                            textAnchor="middle"
                            className={`text-xs font-semibold transition-all duration-500 ${
                              activeConnections.includes(node.id)
                                ? "fill-white drop-shadow-sm"
                                : darkMode
                                  ? "fill-slate-300"
                                  : "fill-slate-600"
                            }`}
                          >
                            {node.label}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Add other sections here based on the prompt if needed */}
    </div>
  )
}
