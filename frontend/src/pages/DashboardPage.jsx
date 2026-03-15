import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { createSseStream, getSessionStatus } from '../api.js'

const STEP_ICONS = {
    START: { icon: '🚀', bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
    SEARCH: { icon: '🔍', bg: 'bg-violet-500/20', text: 'text-violet-400', border: 'border-violet-500/30' },
    SEARCH_DONE: { icon: '✅', bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30' },
    ANALYZE: { icon: '📖', bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/30' },
    ANALYZE_DONE: { icon: '✅', bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30' },
    REPORT: { icon: '📝', bg: 'bg-cyan-500/20', text: 'text-cyan-400', border: 'border-cyan-500/30' },
    REPORT_DONE: { icon: '✅', bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30' },
    COMPLETE: { icon: '🎉', bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30' },
    ERROR: { icon: '❌', bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
}

const DEFAULT_STEP = { icon: '⚙️', bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/30' }

function StatusBadge({ status }) {
    if (status === 'RUNNING') return (
        <span className="badge-running">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            Running
        </span>
    )
    if (status === 'DONE') return (
        <span className="badge-done">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Complete
        </span>
    )
    if (status === 'FAILED') return (
        <span className="badge-failed">
            <span className="w-2 h-2 rounded-full bg-red-400" />
            Failed
        </span>
    )
    return (
        <span className="badge-pending">
            <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" />
            Pending
        </span>
    )
}

function AgentStepItem({ step, index }) {
    const style = STEP_ICONS[step.stepType] || DEFAULT_STEP
    const time = step.timestamp ? new Date(step.timestamp).toLocaleTimeString() : ''
    return (
        <div className="flex gap-3 animate-fade-in">
            <div className={`step-icon ${style.bg} border ${style.border} ${style.text} mt-0.5`}>
                <span className="text-base leading-none">{style.icon}</span>
            </div>
            <div className="flex-1 min-w-0">
                <p className={`text-sm ${style.text} font-medium leading-relaxed`}>{step.content}</p>
                {time && <p className="text-xs text-gray-600 mt-0.5 font-mono">{time}</p>}
            </div>
        </div>
    )
}

export default function DashboardPage() {
    const { sessionId } = useParams()
    const navigate = useNavigate()
    const [topic, setTopic] = useState('')
    const [status, setStatus] = useState('PENDING')
    const [steps, setSteps] = useState([])
    const [connected, setConnected] = useState(false)
    const [error, setError] = useState(null)
    const stepsEndRef = useRef(null)
    const eventSourceRef = useRef(null)
    const seenStepIds = useRef(new Set())

    // Auto-scroll to bottom of steps
    useEffect(() => {
        stepsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [steps])

    useEffect(() => {
        // Fetch initial status
        getSessionStatus(sessionId)
            .then(data => {
                setTopic(data.topic)
                setStatus(data.status)
                if (data.steps && data.steps.length > 0) {
                    const mapped = data.steps.map(s => ({
                        id: s.id,
                        stepType: s.stepType,
                        content: s.content,
                        timestamp: s.timestamp,
                    }))
                    setSteps(mapped)
                    mapped.forEach(s => seenStepIds.current.add(s.id))
                }
            })
            .catch(err => setError('Failed to load session status.'))

        // Connect SSE
        const es = createSseStream(sessionId)
        eventSourceRef.current = es
        setConnected(true)

        es.addEventListener('agent-step', (event) => {
            try {
                const data = JSON.parse(event.data)
                setSteps(prev => {
                    // Deduplicate by content+type
                    const isDuplicate = prev.some(
                        s => s.stepType === data.stepType && s.content === data.content
                    )
                    if (isDuplicate) return prev
                    return [...prev, { ...data, id: Date.now() }]
                })
            } catch (e) {
                console.error('Failed to parse SSE event:', e)
            }
        })

        es.addEventListener('status-update', (event) => {
            try {
                const data = JSON.parse(event.data)
                setStatus(data.status)
                if (data.status === 'DONE' || data.status === 'FAILED') {
                    es.close()
                    setConnected(false)
                }
            } catch (e) {
                console.error('Failed to parse status event:', e)
            }
        })

        es.onerror = () => {
            setConnected(false)
            es.close()
            // Poll for status if SSE disconnects
            getSessionStatus(sessionId)
                .then(data => setStatus(data.status))
                .catch(() => { })
        }

        return () => {
            es.close()
        }
    }, [sessionId])

    const stepCount = steps.length
    const progress = Math.min(
        status === 'DONE' ? 100 :
            status === 'FAILED' ? 100 :
                stepCount === 0 ? 5 :
                    Math.round((stepCount / 9) * 95),
        100
    )

    return (
        <div className="min-h-screen bg-gray-950 px-4 py-8">
            {/* Header */}
            <header className="max-w-7xl mx-auto flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => navigate('/')}
                        className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors"
                        aria-label="Back to home"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-white">Research Dashboard</h1>
                        <p className="text-xs text-gray-500 font-mono">Session #{sessionId}</p>
                    </div>
                </div>
                <StatusBadge status={status} />
            </header>

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left panel: Live agent steps */}
                <div className="lg:col-span-2">
                    <div className="card h-full flex flex-col" style={{ minHeight: '600px' }}>
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-gray-600'}`} />
                                <h2 className="font-semibold text-gray-200 text-sm">
                                    Agent Activity Log
                                </h2>
                            </div>
                            <span className="text-xs text-gray-600 font-mono">{stepCount} steps</span>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-4 pr-2" style={{ maxHeight: '520px' }}>
                            {steps.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-64 text-center">
                                    <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center mb-4">
                                        <svg className="w-6 h-6 text-gray-600 animate-spin" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                        </svg>
                                    </div>
                                    <p className="text-gray-500 text-sm">Waiting for agent to start...</p>
                                </div>
                            ) : (
                                steps.map((step, i) => (
                                    <AgentStepItem key={`${step.id || i}-${step.stepType}`} step={step} index={i} />
                                ))
                            )}
                            <div ref={stepsEndRef} />
                        </div>

                        {/* Terminal cursor */}
                        {connected && (
                            <div className="mt-4 pt-4 border-t border-gray-800 flex items-center gap-2 font-mono text-xs text-gray-600">
                                <span className="text-emerald-500">agent@research</span>
                                <span className="text-gray-700">~</span>
                                <span className="text-gray-500">$</span>
                                <span className="w-2 h-4 bg-gray-600 cursor-blink" />
                            </div>
                        )}
                    </div>
                </div>

                {/* Right panel: Status + info */}
                <div className="space-y-5">
                    {/* Topic card */}
                    <div className="card">
                        <p className="text-xs text-gray-500 uppercase tracking-wider font-medium mb-2">Research Topic</p>
                        <p className="text-white font-semibold leading-snug">
                            {topic || 'Loading...'}
                        </p>
                    </div>

                    {/* Progress card */}
                    <div className="card">
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Progress</p>
                            <span className="text-sm font-bold text-gray-300">{progress}%</span>
                        </div>
                        <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${status === 'DONE' ? 'bg-emerald-500' :
                                        status === 'FAILED' ? 'bg-red-500' :
                                            'progress-animated'
                                    }`}
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                        <div className="mt-4 space-y-2">
                            {[
                                { label: 'Web Search', done: stepCount >= 2 },
                                { label: 'Article Analysis', done: stepCount >= 5 },
                                { label: 'Report Generation', done: stepCount >= 7 },
                                { label: 'Complete', done: status === 'DONE' },
                            ].map(({ label, done }) => (
                                <div key={label} className="flex items-center gap-2 text-sm">
                                    <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${done ? 'bg-emerald-500' : 'bg-gray-800 border border-gray-700'
                                        }`}>
                                        {done && (
                                            <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        )}
                                    </div>
                                    <span className={done ? 'text-gray-300' : 'text-gray-600'}>{label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Action card */}
                    <div className="card">
                        {status === 'DONE' ? (
                            <div className="text-center">
                                <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
                                    <span className="text-2xl">🎉</span>
                                </div>
                                <p className="text-gray-300 text-sm mb-4 font-medium">
                                    Research complete! Your report is ready.
                                </p>
                                <button
                                    onClick={() => navigate(`/report/${sessionId}`)}
                                    className="btn-primary w-full"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    View Full Report
                                </button>
                            </div>
                        ) : status === 'FAILED' ? (
                            <div className="text-center">
                                <div className="w-14 h-14 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center mx-auto mb-4">
                                    <span className="text-2xl">❌</span>
                                </div>
                                <p className="text-gray-400 text-sm mb-4">Research failed. Please try again.</p>
                                <button onClick={() => navigate('/')} className="btn-secondary w-full">
                                    Start New Research
                                </button>
                            </div>
                        ) : (
                            <div className="text-center">
                                <div className="w-14 h-14 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center mx-auto mb-4">
                                    <svg className="w-7 h-7 text-amber-400 animate-spin" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                    </svg>
                                </div>
                                <p className="text-gray-400 text-sm">
                                    Agent is working... The report will be ready once all steps complete.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
