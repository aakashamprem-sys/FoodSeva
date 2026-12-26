import React from "react";

export default class ErrorBoundary extends React.Component {
  state = { err: null };
  static getDerivedStateFromError(e) { return { err: e }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ padding: "32px 24px", textAlign: "center", fontFamily: "system-ui" }}>
        <p style={{ fontWeight: 700, fontSize: "1.1rem", marginBottom: 8 }}>Something went wrong</p>
        <p style={{ color: "#5f6b7a", marginBottom: 20 }}>{this.state.err.message}</p>
        <button
          onClick={() => { this.setState({ err: null }); window.location.reload(); }}
          style={{ background: "#1f5f4f", color: "#fff", border: 0, padding: "12px 24px", borderRadius: 8, fontWeight: 600, cursor: "pointer" }}
        >
          Reload
        </button>
      </div>
    );
  }
}