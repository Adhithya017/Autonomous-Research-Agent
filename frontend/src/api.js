import axios from 'axios'

// Base URL - proxied to http://localhost:8080 via Vite config
const API_BASE = '/api/research'

/**
 * Start a new research session
 * @param {string} topic - The research topic
 * @returns {Promise<{sessionId: number, topic: string, status: string}>}
 */
export const startResearch = async (topic) => {
    const response = await axios.post(`${API_BASE}/start`, { topic })
    return response.data
}

/**
 * Get session status and all logged agent steps
 * @param {number} sessionId
 * @returns {Promise<{sessionId, topic, status, createdAt, steps: Array}>}
 */
export const getSessionStatus = async (sessionId) => {
    const response = await axios.get(`${API_BASE}/${sessionId}/status`)
    return response.data
}

/**
 * Get the final research report and citations
 * @param {number} sessionId
 * @returns {Promise<{sessionId, topic, reportId, markdownContent, citations: Array}>}
 */
export const getReport = async (sessionId) => {
    const response = await axios.get(`${API_BASE}/${sessionId}/report`)
    return response.data
}

/**
 * Create an EventSource for SSE streaming of agent steps
 * @param {number} sessionId
 * @returns {EventSource}
 */
export const createSseStream = (sessionId) => {
    return new EventSource(`${API_BASE}/${sessionId}/stream`)
}
