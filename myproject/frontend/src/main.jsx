import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "../../static/css/site.css";

class ErrorBoundary extends Component {
    state = { hasError: false };

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    render() {
        if (!this.state.hasError) return this.props.children;
        return (
            <main className="error-page">
                <section className="error-card" aria-labelledby="react-error-title">
                    <span className="eyebrow">A brief change of plans</span>
                    <h1>Oops</h1>
                    <h2 id="react-error-title">This page needs a refresh.</h2>
                    <p>Something unexpected happened while rendering the experience.</p>
                    <button className="button-primary" type="button" onClick={() => window.location.reload()}>Try again <span aria-hidden="true">&rarr;</span></button>
                </section>
            </main>
        );
    }
}

createRoot(document.getElementById("root")).render(<StrictMode><ErrorBoundary><App /></ErrorBoundary></StrictMode>);
