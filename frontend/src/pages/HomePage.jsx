import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { startResearch } from '../api.js'

const EXAMPLE_TOPICS = [
    'Impact of AI on healthcare in 2024',
    'Quantum computing breakthroughs and applications',
    'Climate change mitigation strategies 2024',
    'Future of remote work and digital nomadism',
    'Generative AI in creative industries',
]

export default function HomePage() {
    const [topic, setTopic] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        const trimmed = topic.trim()
        if (!trimmed) {
            setError('Please enter a research topic.')
            return
        }
        setLoading(true)
        setError('')
        try {
            const data = await startResearch(trimmed)
            navigate(`/dashboard/${data.sessionId}`)
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to start research. Is the backend running?')
            setLoading(false)
        }
    }

    const handleExampleClick = (t) => {
        setTopic(t)
        setError('')
    }

    return (
        <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
            {/* Background gradient orbs */}
            <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-brand-600/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-purple-600/8 rounded-full blur-3xl pointer-events-none" />

            {/* Header */}
            <div className="text-center mb-12 animate-fade-in relative z-10">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/15 border border-brand-500/30 text-brand-400 text-sm font-medium mb-6">
                    <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse-slow" />
                    AI-Powered Research Agent
                </div>
                <h1 className="text-5xl sm:text-6xl font-extrabold text-white mb-4 tracking-tight">
                    Autonomous{' '}
                    <span className="bg-gradient-to-r from-brand-400 to-purple-400 bg-clip-text text-transparent">
                        Research
                    </span>{' '}
                    Agent
                </h1>
                <p className="text-gray-400 text-lg sm:text-xl max-w-2xl mx-auto leading-relaxed">
                    Enter any topic and watch our AI agent autonomously search the web,
                    analyze articles, and synthesize a professional research report — in real time.
                </p>
            </div>

            {/* Main Card */}
            <div className="w-full max-w-2xl relative z-10">
                <div className="card glow-blue">
                    <form onSubmit={handleSubmit}>
                        <label htmlFor="topic-input" className="block text-sm font-medium text-gray-300 mb-2">
                            Research Topic
                        </label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                            <input
                                id="topic-input"
                                type="text"
                                value={topic}
                                onChange={(e) => { setTopic(e.target.value); setError('') }}
                                placeholder="e.g. Impact of AI on healthcare 2024"
                                className="input-field pl-12 pr-4 py-4 text-base"
                                disabled={loading}
                                autoFocus
                            />
                        </div>

                        {error && (
                            <div className="mt-3 flex items-center gap-2 text-red-400 text-sm">
                                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || !topic.trim()}
                            className="btn-primary w-full mt-4 py-4 text-base"
                        >
                            {loading ? (
                                <>
                                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                    Starting Research...
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                    Start Research
                                </>
                            )}
                        </button>
                    </form>

                    {/* Example topics */}
                    <div className="mt-6 pt-6 border-t border-gray-800">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
                            Try an example
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {EXAMPLE_TOPICS.map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => handleExampleClick(t)}
                                    disabled={loading}
                                    className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700
                             text-gray-300 hover:text-white border border-gray-700 hover:border-gray-600
                             transition-all duration-150 disabled:opacity-50"
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Feature grid */}
                <div className="grid grid-cols-3 gap-4 mt-6">
                    {[
                        { icon: '🔍', label: 'Web Search', desc: 'Tavily AI Search' },
                        { icon: '🧠', label: 'AI Analysis', desc: 'Claude 3 Haiku' },
                        { icon: '📄', label: 'Full Report', desc: 'Markdown + Citations' },
                    ].map(({ icon, label, desc }) => (
                        <div key={label} className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 text-center">
                            <div className="text-2xl mb-1">{icon}</div>
                            <div className="text-sm font-semibold text-gray-200">{label}</div>
                            <div className="text-xs text-gray-500 mt-0.5">{desc}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <p className="mt-12 text-xs text-gray-600 relative z-10">
                Powered by Claude AI · Tavily Search · Spring Boot · React
            </p>
        </div>
    )
}
