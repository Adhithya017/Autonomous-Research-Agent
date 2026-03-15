import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getReport } from '../api.js'

function RelevanceBar({ score }) {
    const pct = Math.round((score || 0) * 100)
    return (
        <div className="flex items-center gap-2 mt-2">
            <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                <div
                    className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                />
            </div>
            <span className="text-xs text-gray-500 font-mono w-10 text-right">{pct}%</span>
        </div>
    )
}

function CitationCard({ citation, index }) {
    const domain = (() => {
        try { return new URL(citation.url).hostname.replace('www.', '') }
        catch { return citation.url }
    })()

    return (
        <a
            href={citation.url}
            target="_blank"
            rel="noopener noreferrer"
            className="card-glow group flex flex-col gap-2 hover:bg-gray-800/50 transition-all duration-200 no-underline"
        >
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-500/20 text-brand-400
                           border border-brand-500/30 flex items-center justify-center text-xs font-bold">
                        {index + 1}
                    </span>
                    <span className="text-xs text-gray-500 font-mono truncate">{domain}</span>
                </div>
                <svg className="w-4 h-4 text-gray-600 group-hover:text-brand-400 flex-shrink-0 transition-colors"
                    fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
            </div>
            <p className="text-sm text-gray-300 font-medium leading-snug group-hover:text-white transition-colors">
                {citation.title || 'Untitled Source'}
            </p>
            <RelevanceBar score={citation.relevanceScore} />
        </a>
    )
}

export default function ReportPage() {
    const { sessionId } = useParams()
    const navigate = useNavigate()
    const [report, setReport] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const printRef = useRef(null)

    useEffect(() => {
        getReport(sessionId)
            .then(data => {
                setReport(data)
                setLoading(false)
            })
            .catch(err => {
                setError(err.response?.data?.error || 'Failed to load report.')
                setLoading(false)
            })
    }, [sessionId])

    const handlePrint = () => {
        const printWindow = window.open('', '_blank')
        const markdownContent = report?.markdownContent || ''
        const citations = report?.citations || []

        printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Research Report - ${report?.topic || 'Report'}</title>
          <style>
            body { font-family: Georgia, serif; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #1a1a1a; line-height: 1.7; }
            h1 { font-size: 2em; border-bottom: 2px solid #ccc; padding-bottom: 12px; }
            h2 { font-size: 1.5em; margin-top: 2em; color: #2563eb; }
            h3 { font-size: 1.2em; margin-top: 1.5em; }
            p { margin-bottom: 1em; }
            ul, ol { margin-bottom: 1em; padding-left: 2em; }
            li { margin-bottom: 0.4em; }
            blockquote { border-left: 4px solid #2563eb; margin: 1.5em 0; padding: 0.5em 1em; color: #555; }
            pre { background: #f5f5f5; padding: 1em; border-radius: 6px; overflow-x: auto; }
            code { background: #f0f0f0; padding: 2px 5px; border-radius: 3px; font-size: 0.9em; }
            .citations { margin-top: 2em; padding-top: 1em; border-top: 1px solid #ccc; }
            .citation-item { margin-bottom: 1em; }
            .citation-url { color: #2563eb; word-break: break-all; }
            hr { border: none; border-top: 1px solid #eee; margin: 2em 0; }
            @media print { body { margin: 20px; } }
          </style>
        </head>
        <body>
          <div id="content"></div>
          <script>
            document.getElementById('content').innerHTML = ${JSON.stringify(
            markdownContent
                .replace(/^# (.+)$/gm, '<h1>$1</h1>')
                .replace(/^## (.+)$/gm, '<h2>$1</h2>')
                .replace(/^### (.+)$/gm, '<h3>$1</h3>')
                .replace(/^\* (.+)$/gm, '<li>$1</li>')
                .replace(/^- (.+)$/gm, '<li>$1</li>')
                .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.+?)\*/g, '<em>$1</em>')
                .replace(/\n\n/g, '</p><p>')
                .replace(/^/, '<p>')
            + '</p>'
        )};
          </script>
        </body>
      </html>
    `)
        printWindow.document.close()
        printWindow.focus()
        setTimeout(() => printWindow.print(), 500)
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <div className="text-center">
                    <svg className="w-12 h-12 text-brand-500 animate-spin mx-auto mb-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <p className="text-gray-400 text-sm">Loading your research report...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
                <div className="card max-w-md text-center">
                    <div className="w-14 h-14 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center mx-auto mb-4">
                        <span className="text-2xl">❌</span>
                    </div>
                    <h2 className="text-lg font-semibold text-white mb-2">Report Unavailable</h2>
                    <p className="text-gray-400 text-sm mb-6">{error}</p>
                    <div className="flex gap-3 justify-center">
                        <button onClick={() => navigate(`/dashboard/${sessionId}`)} className="btn-secondary">
                            Back to Dashboard
                        </button>
                        <button onClick={() => navigate('/')} className="btn-primary">
                            New Research
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-950">
            {/* Top navigation */}
            <header className="sticky top-0 z-50 bg-gray-950/90 backdrop-blur-md border-b border-gray-800">
                <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            onClick={() => navigate(`/dashboard/${sessionId}`)}
                            className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors flex-shrink-0"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <div className="min-w-0">
                            <h1 className="text-sm font-semibold text-white truncate">Research Report</h1>
                            <p className="text-xs text-gray-500 truncate">{report?.topic}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                        <button onClick={handlePrint} className="btn-secondary py-2 px-4 text-sm">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                    d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            Print / Save PDF
                        </button>
                        <button onClick={() => navigate('/')} className="btn-primary py-2 px-4 text-sm">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            New Research
                        </button>
                    </div>
                </div>
            </header>

            <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 xl:grid-cols-4 gap-8">
                {/* Report content */}
                <main className="xl:col-span-3">
                    <div className="card" ref={printRef}>
                        {/* Report meta */}
                        <div className="flex flex-wrap items-center gap-3 mb-8 pb-6 border-b border-gray-800">
                            <span className="badge bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                ✅ Research Complete
                            </span>
                            <span className="text-xs text-gray-500 font-mono">
                                Session #{sessionId}
                            </span>
                            {report?.createdAt && (
                                <span className="text-xs text-gray-500">
                                    {new Date(report.createdAt).toLocaleDateString('en-US', {
                                        year: 'numeric', month: 'long', day: 'numeric'
                                    })}
                                </span>
                            )}
                            <span className="text-xs text-gray-500">
                                {report?.citations?.length || 0} sources
                            </span>
                        </div>

                        {/* Markdown report */}
                        <div className="prose-dark">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {report?.markdownContent || ''}
                            </ReactMarkdown>
                        </div>
                    </div>
                </main>

                {/* Sidebar: citations */}
                <aside className="xl:col-span-1">
                    <div className="sticky top-20">
                        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <svg className="w-4 h-4 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                    d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            Sources ({report?.citations?.length || 0})
                        </h2>

                        <div className="space-y-3">
                            {report?.citations?.length > 0 ? (
                                report.citations
                                    .sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0))
                                    .map((citation, i) => (
                                        <CitationCard key={citation.id || i} citation={citation} index={i} />
                                    ))
                            ) : (
                                <p className="text-sm text-gray-600">No citations available.</p>
                            )}
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    )
}
