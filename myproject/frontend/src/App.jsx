import { useEffect, useMemo, useRef, useState } from "react";
import { appConfig } from "./api/config.js";
import { authService, explorationService, inquiryService, journeyService } from "./api/services.js";
import { demoCredentials } from "./api/seedData.js";

const slides = [
    { image: "/static/images/india/hero-ladakh.jpg", label: "Himalayan dawn in Ladakh" },
    { image: "/static/images/india/hero-rajasthan.jpeg", label: "Amber fort country in Rajasthan" },
    { image: "/static/images/india/hero-kerala.jpg", label: "Kerala backwaters at sunrise" },
];

const exploreBackgrounds = [
    "/static/images/india/hero-rajasthan.jpeg",
    "/static/images/india/hero-ladakh.jpg",
    "/static/images/india/kerala.jpg",
];

function getRoute() {
    const segments = window.location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (!segments.length) return { name: "home" };
    if (segments[0] === "itinerary") return { name: "itinerary", destinationId: segments[1], planId: segments[2] };
    return { name: segments[0] };
}

function goTo(hash) {
    window.location.hash = hash;
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function readStoredTraveller() {
    try {
        const value = window.sessionStorage.getItem("solstice_traveller");
        return value ? JSON.parse(value) : null;
    } catch {
        return null;
    }
}

function Status({ message, state = "info", className = "" }) {
    return <div className={`status ${className}`.trim()} data-state={state} role="status" aria-live="polite" hidden={!message}>{message}</div>;
}

function Header({ menuOpen, setMenuOpen }) {
    const closeMenu = () => setMenuOpen(false);
    return (
        <header className="site-header">
            <div className="header-inner page-width">
                <a className="brand" href="#top" aria-label="Solstice Travel Co. home" onClick={closeMenu}>
                    <span className="brand__mark" aria-hidden="true">S</span>
                    <span className="brand__wordmark"><span className="brand__name">SOLSTICE</span><span className="brand__descriptor">TRAVEL CO.</span></span>
                </a>
                <button className="menu-toggle" type="button" aria-label="Open navigation" aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen((open) => !open)}>Menu</button>
                <nav className="main-nav" id="main-navigation" data-open={menuOpen} aria-label="Main navigation">
                    <a href="#journeys" onClick={closeMenu}>Journeys</a>
                    <a href="#about" onClick={closeMenu}>Our story</a>
                    <a href="#footer" onClick={closeMenu}>Contact</a>
                </nav>
                <a className="header-cta" href="#/login" onClick={closeMenu}>Explore further&nbsp; &rarr;</a>
            </div>
        </header>
    );
}

function JourneyCard({ journey, onSelect }) {
    return (
        <article className="destination-card">
            <a href="#plan" aria-label={`Plan a journey to ${journey.title}`} onClick={() => onSelect(journey.title)}>
                <div className="destination-card__image">
                    <img src={journey.image} alt={journey.alt || journey.title} loading="lazy" />
                    <span className="destination-card__tag">{journey.country} · {journey.duration}</span>
                    <div className="destination-card__caption">
                        <div><h3>{journey.title}</h3><p>{journey.tag}</p></div>
                        <span className="destination-card__arrow" aria-hidden="true">&rarr;</span>
                    </div>
                </div>
                <div className="destination-card__meta"><span>Small group journey</span><strong>From {journey.price}</strong></div>
            </a>
        </article>
    );
}

function Journeys({ onSelect }) {
    const [journeys, setJourneys] = useState([]);
    const [query, setQuery] = useState("");
    const [type, setType] = useState("all");
    const [status, setStatus] = useState({ message: "Loading journeys…", state: "info" });

    useEffect(() => {
        let cancelled = false;
        setStatus({ message: "Loading journeys…", state: "info" });
        journeyService.list({ query, type }).then((response) => {
            if (cancelled) return;
            setJourneys(response.data || []);
            setStatus({ message: "", state: "info" });
        }).catch((error) => {
            if (cancelled) return;
            setJourneys([]);
            setStatus({ message: error.message || "Journeys could not be loaded.", state: "error" });
        });
        return () => { cancelled = true; };
    }, [query, type]);

    return (
        <section className="section" id="journeys" aria-labelledby="journeys-title">
            <div className="page-width">
                <div className="section-heading">
                    <div><span className="eyebrow">A few places to begin</span><h2 id="journeys-title">Somewhere calling?</h2></div>
                    <p>Come for the faraway views. Stay for the little moments that make a place feel like yours.</p>
                </div>
                <div className="journey-tools" role="search" aria-label="Filter journeys">
                    <label className="sr-only" htmlFor="journey-search">Search journeys</label>
                    <input className="field-control journey-search" id="journey-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search destinations" autoComplete="off" />
                    <label className="sr-only" htmlFor="journey-filter">Filter by travel style</label>
                    <select className="field-control" id="journey-filter" value={type} onChange={(event) => setType(event.target.value)}>
                        <option value="all">All styles</option><option value="mountains">Mountains</option><option value="culture">Culture</option><option value="coast">Coast</option>
                    </select>
                </div>
                <Status message={status.message} state={status.state} />
                <div className="destination-grid" aria-live="polite" aria-busy={status.message === "Loading journeys…"}>
                    {!status.message && !journeys.length && <div className="empty-state"><strong>No journeys found</strong><span>{appConfig.enableSeedData ? "Try a different search or filter." : "Your connected backend has no published journeys yet."}</span></div>}
                    {journeys.map((journey) => <JourneyCard key={journey.id} journey={journey} onSelect={onSelect} />)}
                </div>
            </div>
        </section>
    );
}

function Story() {
    return (
        <section className="story-band" id="about" aria-labelledby="story-title">
            <div className="story-panel page-width">
                <div className="story-panel__copy">
                    <span className="eyebrow">The Solstice way</span>
                    <h2 id="story-title">Travel a little closer to what matters.</h2>
                    <p>We bring good people together, find the places worth lingering in, and leave room for the unexpected. That is how a trip becomes a story.</p>
                    <a className="text-link" href="#plan">Get to know us <span aria-hidden="true">&rarr;</span></a>
                </div>
                <img className="story-panel__image" src="/static/images/india/hero-kerala.jpg" alt="A Kerala houseboat moving through calm backwaters" loading="lazy" />
            </div>
        </section>
    );
}

function InquiryForm({ selectedDestination, onTravellerSaved }) {
    const formRef = useRef(null);
    const [status, setStatus] = useState({ message: "", state: "info" });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (selectedDestination && formRef.current) formRef.current.elements.destination.value = selectedDestination;
    }, [selectedDestination]);

    async function submitInquiry(event) {
        event.preventDefault();
        if (!formRef.current.reportValidity()) return;
        const input = Object.fromEntries(new FormData(formRef.current).entries());
        setSubmitting(true);
        setStatus({ message: "Sending your note…", state: "info" });
        try {
            await inquiryService.submit(input);
            const traveller = { name: input.name, email: input.email };
            try { window.sessionStorage.setItem("solstice_traveller", JSON.stringify(traveller)); } catch { /* session storage may be unavailable */ }
            onTravellerSaved?.(traveller);
            goTo("#/explore");
            setStatus({ message: appConfig.enableSeedData ? "Your demo inquiry was captured locally. Connect a backend before accepting real requests." : "Thanks — your inquiry has been sent.", state: "success" });
        } catch (error) {
            setStatus({ message: error.message || "Your details could not be saved. Please try again.", state: "error" });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="plan-section" id="plan" aria-labelledby="plan-title">
            <div className="plan-card page-width">
                <div className="plan-card__video" aria-hidden="true"><video autoPlay muted loop playsInline preload="metadata"><source src="/static/images/login%20bg.mp4" type="video/mp4" /></video></div>
                <div><span className="eyebrow">Start here</span><h2 id="plan-title">Tell us where your curiosity is pointing.</h2><p>Complete these details to unlock the explore page and shape a journey with room for the moments you cannot plan.</p></div>
                <form className="inquiry-form" ref={formRef} onSubmit={submitInquiry} noValidate>
                    <div className="form-field"><label htmlFor="inquiry-name">Your name</label><input id="inquiry-name" name="name" type="text" required minLength="2" autoComplete="name" placeholder="Alex Morgan" /></div>
                    <div className="form-field"><label htmlFor="inquiry-email">Email address</label><input id="inquiry-email" name="email" type="email" required autoComplete="email" placeholder="alex@example.com" /></div>
                    <div className="form-field form-field--full"><label htmlFor="inquiry-destination">Destination</label><select id="inquiry-destination" name="destination" required defaultValue=""><option value="">Choose a starting point</option><option value="Ladakh, wide open">Ladakh, wide open</option><option value="Rajasthan, golden">Rajasthan, golden</option><option value="Kerala, unhurried">Kerala, unhurried</option></select></div>
                    <div className="form-field form-field--full"><label htmlFor="inquiry-message">A little about your plans</label><textarea id="inquiry-message" name="message" required minLength="10" placeholder="Tell us what you are dreaming about…" /></div>
                    <div className="form-actions"><button className="button-primary" type="submit" disabled={submitting}>{submitting ? "Saving your details..." : "Explore further"} <span aria-hidden="true">&rarr;</span></button><Status message={status.message} state={status.state} /></div>
                </form>
            </div>
        </section>
    );
}

function AboutUs() {
    return (
        <section className="about-section" aria-labelledby="about-us-title">
            <div className="about-card page-width">
                <div className="about-card__copy">
                    <span className="eyebrow">About us</span>
                    <h2 id="about-us-title">Journeys with a little more feeling.</h2>
                    <p>Solstice Travel Co. creates thoughtful journeys across India for curious travellers who want meaningful places, unhurried days and the freedom to follow a beautiful detour.</p>
                    <p>From the quiet lagoons of kerala to high Himalayan passes, we connect you with landscapes, local stories and small moments that stay with you long after the journey home.</p>
                    <div className="about-card__details"><span>Curated routes</span><span>Local perspective</span><span>Room to wander</span></div>
                </div>
                <img className="about-card__image" src="/static/images/india/Konkan.jpg" alt="The Konkan coast in India" loading="lazy" />
            </div>
        </section>
    );
}

function PortalHeader({ user }) {
    return (
        <header className="portal-header">
            <div className="portal-header__inner page-width">
                <a className="portal-brand" href="#" aria-label="Solstice Travel Co. home"><span className="brand__mark">S</span><span><strong>SOLSTICE</strong><small>TRAVEL CO.</small></span></a>
                <nav className="portal-nav" aria-label="Account navigation">
                    {user ? <><a href="#/explore">Your journeys</a><span className="portal-user">{user.name}</span></> : <a href="#">Return home</a>}
                </nav>
            </div>
        </header>
    );
}

function LoginPage({ onLogin, notice = "" }) {
    const [credentials, setCredentials] = useState({ email: demoCredentials[0]?.email || "", password: demoCredentials[0]?.password || "" });
    const [status, setStatus] = useState({ message: notice, state: notice ? "info" : "" });
    const [submitting, setSubmitting] = useState(false);
    const googleButtonRef = useRef(null);

    useEffect(() => {
        if (!appConfig.googleClientId || !googleButtonRef.current) return undefined;
        let cancelled = false;

        const renderGoogleButton = () => {
            if (cancelled || !googleButtonRef.current || !globalThis.google?.accounts?.id) return;
            globalThis.google.accounts.id.initialize({
                client_id: appConfig.googleClientId,
                callback: async (googleResponse) => {
                    if (!googleResponse?.credential) {
                        setStatus({ message: "Google sign-in was cancelled or did not return a credential.", state: "error" });
                        return;
                    }
                    setSubmitting(true);
                    setStatus({ message: "Verifying your Google account…", state: "info" });
                    try {
                        const response = await authService.googleLogin(googleResponse.credential);
                        const user = response?.user || response?.data;
                        if (user) {
                            try {
                                window.sessionStorage.setItem("solstice_traveller", JSON.stringify(user));
                            } catch {
                                // Ignore storage errors.
                            }
                            onLogin(user);
                            goTo("#/explore");
                        }
                    } catch (error) {
                        setStatus({ message: error.message || "Google sign-in failed.", state: "error" });
                    } finally {
                        if (!cancelled) setSubmitting(false);
                    }
                },
            });
            googleButtonRef.current.innerHTML = "";
            globalThis.google.accounts.id.renderButton(googleButtonRef.current, {
                theme: "outline",
                size: "large",
                width: 320,
                text: "continue_with",
            });
        };

        if (globalThis.google?.accounts?.id) {
            renderGoogleButton();
            return () => { cancelled = true; };
        }

        const existingScript = document.querySelector("script[data-solstice-gsi]");
        if (existingScript) {
            existingScript.addEventListener("load", renderGoogleButton, { once: true });
            return () => { cancelled = true; };
        }

        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.dataset.solsticeGsi = "true";
        script.addEventListener("load", renderGoogleButton, { once: true });
        script.addEventListener("error", () => {
            if (!cancelled) setStatus({ message: "Could not load Google Sign-In.", state: "error" });
        }, { once: true });
        document.head.appendChild(script);

        return () => { cancelled = true; };
    }, [onLogin]);

    async function submitLogin(event) {
        event.preventDefault();
        setSubmitting(true);
        setStatus({ message: "Checking your access…", state: "info" });
        try {
            const response = await authService.login(credentials);
            onLogin(response.data);
        } catch (error) {
            setStatus({ message: error.message || "We could not sign you in.", state: "error" });
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="portal-shell portal-shell--login" style={{ "--portal-bg-image": 'url("/static/images/india/hero-ladakh.jpg")' }}>
            <PortalHeader />
            <main className="auth-shell page-width">
                <section className="auth-card" aria-labelledby="login-title">
                    <div className="auth-card__intro"><span className="eyebrow">Your private preview</span><h1 id="login-title">Go a little further.</h1><p>Sign in to explore longer journeys, compare travel plans and follow each route from first arrival to final goodbye.</p></div>
                    <form className="auth-form" onSubmit={submitLogin}>
                        <div className="form-field form-field--light"><label htmlFor="login-email">Email address</label><input id="login-email" type="email" value={credentials.email} onChange={(event) => setCredentials({ ...credentials, email: event.target.value })} required autoComplete="email" /></div>
                        <div className="form-field form-field--light"><label htmlFor="login-password">Password</label><input id="login-password" type="password" value={credentials.password} onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} required autoComplete="current-password" /></div>
                        <button className="button-primary" type="submit" disabled={submitting}>{submitting ? "Opening your preview…" : "Explore further"}<span aria-hidden="true">&rarr;</span></button>
                        {appConfig.googleClientId ? (
                            <div className="google-signin-slot" ref={googleButtonRef} style={{ marginTop: "12px" }} />
                        ) : (
                            <p className="auth-google-hint" style={{ marginTop: "12px", fontSize: "12px", opacity: 0.8 }}>
                                Configure <code>GOOGLE_CLIENT_ID</code> in <code>.env</code> to enable Google Sign-In.
                            </p>
                        )}
                        <Status message={status.message} state={status.state} />
                    </form>
                    {appConfig.enableSeedData && <div className="demo-credentials"><strong>Demo credentials</strong><p>Use either sample account while seed data is enabled.</p>{demoCredentials.map((credential) => <button type="button" key={credential.email} onClick={() => setCredentials(credential)}><span>{credential.email}</span><code>{credential.password}</code></button>)}</div>}
                </section>
            </main>
        </div>
    );
}

function ExplorePage({ user }) {
    const [destinations, setDestinations] = useState([]);
    const [status, setStatus] = useState({ message: "Loading your destinations…", state: "info" });
    const [activeBackground, setActiveBackground] = useState(0);

    useEffect(() => {
        const timer = window.setInterval(() => setActiveBackground((current) => (current + 1) % exploreBackgrounds.length), 3500);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        let cancelled = false;
        explorationService.listDestinations().then((response) => {
            if (cancelled) return;
            setDestinations(response.data || []);
            setStatus({ message: "", state: "info" });
        }).catch((error) => {
            if (!cancelled) setStatus({ message: error.message || "Destinations could not be loaded.", state: "error" });
        });
        return () => { cancelled = true; };
    }, []);

    return (
        <div className="portal-shell portal-shell--explore">
            <div className="explore-backgrounds" aria-hidden="true">{exploreBackgrounds.map((image, index) => <div className={`explore-background-slide${index === activeBackground ? " explore-background-slide--active" : ""}`} key={image} style={{ backgroundImage: `url("${image}")` }} />)}</div>
            <PortalHeader user={user} />
            <main className="explore-page page-width" aria-labelledby="explore-title">
                <div className="explore-heading"><div><span className="eyebrow">Welcome, {user?.name || "traveller"}</span><h1 id="explore-title">Choose your kind of far away.</h1></div><p>Three carefully shaped places, with short escapes, signature journeys and enough time to settle into the rhythm of a region.</p></div>
                <Status message={status.message} state={status.state} />
                <div className="explore-destination-grid">
                    {!status.message && !destinations.length && <div className="empty-state"><strong>No destinations available</strong><span>Your connected backend has not published any destinations yet.</span></div>}
                    {destinations.map((destination) => <DestinationPlanCard key={destination.id} destination={destination} />)}
                </div>
            </main>
        </div>
    );
}

function DestinationPlanCard({ destination }) {
    return (
        <article className="explore-destination-card">
            <div className="explore-destination-card__image"><img src={destination.image} alt={destination.alt || destination.title} /><span>{destination.country} · {destination.name}</span></div>
            <div className="explore-destination-card__body"><div><span className="eyebrow">{destination.name}</span><h2>{destination.title}</h2><p>{destination.intro}</p></div><ul className="explore-highlights">{(destination.highlights || []).map((highlight) => <li key={highlight}>{highlight}</li>)}</ul><div className="explore-plan-list"><strong className="explore-plan-list__label">Choose your pace</strong>{(destination.plans || []).map((plan) => <button className="explore-plan-card" type="button" key={plan.id} onClick={() => goTo(`#/itinerary/${destination.id}/${plan.id}`)}><span><b>{plan.duration}</b><small>{plan.title}</small></span><span className="explore-plan-card__price">{plan.price}<i aria-hidden="true">&rarr;</i></span></button>)}</div></div>
        </article>
    );
}

/* LegacyRouteMap was replaced by Google Maps.
function LegacyRouteMap({ stops }) {
    const width = 900;
    const height = 280;
    const padding = 78;
    const points = stops.map((stop, index) => ({
        x: stops.length === 1 ? width / 2 : padding + (index * (width - padding * 2)) / (stops.length - 1),
        y: index % 2 ? 188 : 96,
    }));
    return (
        <div className="route-map" role="img" aria-label={`Route map from ${stops[0]?.city} through ${stops.slice(1).map((stop) => stop.city).join(", ")}`}>
            <svg viewBox={`0 0 ${width} ${height}`} focusable="false" aria-hidden="true"><path className="route-map__line-shadow" d={points.map((point, index) => `${index ? "L" : "M"}${point.x} ${point.y}`).join(" ")} /><path className="route-map__line" d={points.map((point, index) => `${index ? "L" : "M"}${point.x} ${point.y}`).join(" ")} />{points.map((point, index) => <g key={stops[index].city}><circle className="route-map__dot-halo" cx={point.x} cy={point.y} r="17" /><circle className="route-map__dot" cx={point.x} cy={point.y} r="8" /><text className="route-map__number" x={point.x} y={point.y + 4} textAnchor="middle">{index + 1}</text><text className="route-map__label" x={point.x} y={index % 2 ? point.y + 43 : point.y - 29} textAnchor="middle">{stops[index].city}</text></g>)}</svg>
            <div className="route-map__legend"><span><i className="route-map__legend-dot" /> Planned route</span><span>{stops.length} stops · {stops.reduce((total, stop) => total + stop.days, 0)} days</span></div>
        </div>
    );
}

}
*/

const routeCoordinates = {
    leh: [34.1526, 77.5771],
    "nubra valley": [34.5758, 77.4948],
    "pangong lake": [33.9072, 78.4573],
    "sham valley": [34.2334, 77.1625],
    hanle: [32.7908, 79.0002],
    "tso moriri": [32.9681, 78.264],
    jaipur: [26.9124, 75.7873],
    pushkar: [26.4897, 74.5511],
    bikaner: [28.0176, 73.315],
    agra: [27.1767, 78.0081],
    delhi: [28.6139, 77.209],
    mandawa: [28.0559, 75.1495],
    jodhpur: [26.2389, 73.0243],
    jaisalmer: [26.9157, 70.9083],
    udaipur: [24.5854, 73.7125],
    kochi: [9.9312, 76.2673],
    munnar: [10.0889, 77.0595],
    alleppey: [9.4981, 76.3388],
    thiruvananthapuram: [8.5241, 76.9366],
    thekkady: [9.6031, 77.161],
    varkala: [8.7379, 76.7163],
    kumarakom: [9.6177, 76.4303],
};

function coordinatesForStop(city, index) {
    const normalized = city.trim().toLowerCase();
    const exact = routeCoordinates[normalized];
    if (exact) return exact;
    const partial = Object.entries(routeCoordinates).find(([name]) => normalized.includes(name) || name.includes(normalized));
    if (partial) return partial[1];
    return [20.5937 + index * 0.1, 78.9629 + index * 0.1];
}

function distanceBetweenKm([lat1, lng1], [lat2, lng2]) {
    const toRadians = (degrees) => (degrees * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const dLat = toRadians(lat2 - lat1);
    const dLng = toRadians(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2
        + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

function computeRouteDistances(coordinates) {
    const legDistances = coordinates.slice(0, -1).map((from, index) => (
        Math.round(distanceBetweenKm(from, coordinates[index + 1]))
    ));
    const cumulativeDistances = [0];
    legDistances.forEach((legKm) => {
        cumulativeDistances.push(cumulativeDistances[cumulativeDistances.length - 1] + legKm);
    });
    return {
        legDistances,
        cumulativeDistances,
        totalDistance: cumulativeDistances[cumulativeDistances.length - 1] || 0,
    };
}

function createPopupDistanceRow(label, value) {
    const row = document.createElement("div");
    row.className = "route-map__popup-row";
    const labelSpan = document.createElement("span");
    labelSpan.textContent = label;
    const valueStrong = document.createElement("strong");
    valueStrong.textContent = value;
    row.append(labelSpan, valueStrong);
    return row;
}

function buildStopPopup({ stop, index, stops, legDistances, cumulativeDistances }) {
    const info = document.createElement("div");
    info.className = "route-map__popup";

    const heading = document.createElement("strong");
    heading.className = "route-map__popup-title";
    heading.textContent = `${index + 1}. ${stop.city}`;

    const description = document.createElement("p");
    description.className = "route-map__popup-commute";
    const dayLabel = `${stop.days} ${stop.days === 1 ? "day" : "days"}`;
    description.textContent = `${dayLabel} · ${stop.stay}. ${stop.commute}`;

    const distances = document.createElement("div");
    distances.className = "route-map__popup-distances";

    if (index > 0) {
        distances.append(
            createPopupDistanceRow(`From ${stops[index - 1].city}`, `${legDistances[index - 1]} km`),
        );
    }
    if (index < stops.length - 1) {
        distances.append(
            createPopupDistanceRow(`To ${stops[index + 1].city}`, `${legDistances[index]} km`),
        );
    }
    const totalRow = createPopupDistanceRow("Total distance travelled", `${cumulativeDistances[index]} km`);
    totalRow.classList.add("route-map__popup-row--total");
    distances.append(totalRow);

    info.append(heading, description, distances);
    return info;
}

function LegacyLeafletRouteMap({ stops }) {
    const mapElementRef = useRef(null);
    const coordinates = useMemo(() => stops.map((stop, index) => coordinatesForStop(stop.city, index)), [stops]);

    useEffect(() => {
        if (!mapElementRef.current || !coordinates.length) return undefined;
        const map = L.map(mapElementRef.current, { scrollWheelZoom: false, zoomControl: true });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19,
        }).addTo(map);

        const routeLine = L.polyline(coordinates, { color: "#8b5e1d", weight: 5, opacity: .9, dashArray: "10 8" }).addTo(map);
        coordinates.slice(0, -1).forEach((from, index) => {
            const to = coordinates[index + 1];
            const midpoint = [
                (from[0] + to[0]) / 2,
                (from[1] + to[1]) / 2,
            ];
            const direction = Math.atan2(-(to[0] - from[0]), to[1] - from[1]) * 180 / Math.PI;
            const arrowIcon = L.divIcon({
                className: "route-map__arrow-icon",
                iconSize: [30, 30],
                iconAnchor: [15, 15],
                html: `<span class="route-map__arrow" style="transform: rotate(${direction}deg)" aria-hidden="true">➜</span>`,
            });
            L.marker(midpoint, { icon: arrowIcon, interactive: false, keyboard: false, zIndexOffset: 100 })
                .addTo(map);
        });
        coordinates.forEach((coordinate, index) => {
            L.circleMarker(coordinate, { radius: 9, color: "#fffdf8", weight: 3, fillColor: "#35694c", fillOpacity: 1 })
                .addTo(map)
                .bindTooltip(`${index + 1}. ${stops[index].city}`, { permanent: true, direction: "top", offset: [0, -9], className: "route-map__tooltip" })
                .bindPopup(`<strong>${stops[index].city}</strong><br>${stops[index].commute}`);
        });
        map.fitBounds(routeLine.getBounds(), { padding: [40, 40] });
        const resizeMap = () => map.invalidateSize();
        window.setTimeout(resizeMap, 0);
        return () => map.remove();
    }, [stops, coordinates]);

    return (
        <div className="route-map route-map--leaflet" role="region" aria-label={`Real map route from ${stops[0]?.city} through ${stops.slice(1).map((stop) => stop.city).join(", ")}`}>
            <div className="route-map__canvas" ref={mapElementRef} />
            <div className="route-map__legend"><span><i className="route-map__legend-dot" /> Planned route · arrows show direction</span><span>{stops.length} stops · {stops.reduce((total, stop) => total + stop.days, 0)} days</span></div>
        </div>
    );
}

let googleMapsPromise;

function loadGoogleMaps(apiKey) {
    if (globalThis.google?.maps) return Promise.resolve(globalThis.google.maps);
    if (!apiKey) return Promise.reject(new Error("Google Maps API key is not configured."));
    if (googleMapsPromise) return googleMapsPromise;

    googleMapsPromise = new Promise((resolve, reject) => {
        const callbackName = "__solsticeGoogleMapsReady";
        const existingScript = document.querySelector("script[data-solstice-google-maps]");
        let timeoutId;
        let settled = false;

        const finish = (error) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timeoutId);
            delete globalThis[callbackName];
            if (error) reject(error);
            else resolve(globalThis.google.maps);
        };

        const handleLoad = () => {
            if (globalThis.google?.maps) finish();
            else finish(new Error("Google Maps loaded without the Maps JavaScript API."));
        };

        globalThis[callbackName] = handleLoad;
        if (existingScript) {
            existingScript.addEventListener("load", handleLoad, { once: true });
            existingScript.addEventListener("error", () => finish(new Error("Google Maps could not be loaded.")), { once: true });
            if (globalThis.google?.maps) handleLoad();
        } else {
            const script = document.createElement("script");
            script.dataset.solsticeGoogleMaps = "true";
            script.async = true;
            script.defer = true;
            script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&loading=async&callback=${callbackName}`;
            script.addEventListener("error", () => finish(new Error("Google Maps could not be loaded. Check the API key and billing setup.")), { once: true });
            document.head.appendChild(script);
        }
        timeoutId = window.setTimeout(() => finish(new Error("Google Maps timed out while loading.")), 15000);
    }).catch((error) => {
        googleMapsPromise = undefined;
        throw error;
    });

    return googleMapsPromise;
}

function RouteMap({ stops }) {
    const mapElementRef = useRef(null);
    const coordinates = useMemo(() => stops.map((stop, index) => coordinatesForStop(stop.city, index)), [stops]);
    const { legDistances, cumulativeDistances, totalDistance } = useMemo(
        () => computeRouteDistances(coordinates),
        [coordinates],
    );
    const [mapStatus, setMapStatus] = useState(() => appConfig.googleMapsApiKey
        ? { state: "loading", message: "Loading Google Maps…" }
        : { state: "missing", message: "Add GOOGLE_MAPS_API_KEY to load this map." });

    useEffect(() => {
        if (!mapElementRef.current || !coordinates.length) return undefined;
        let cancelled = false;
        let cleanupMap = () => {};

        if (!appConfig.googleMapsApiKey) {
            setMapStatus({ state: "missing", message: "Add GOOGLE_MAPS_API_KEY to load this map." });
            return undefined;
        }

        setMapStatus({ state: "loading", message: "Loading Google Maps…" });
        loadGoogleMaps(appConfig.googleMapsApiKey).then((maps) => {
            if (cancelled || !mapElementRef.current) return;

            const map = new maps.Map(mapElementRef.current, {
                center: { lat: coordinates[0][0], lng: coordinates[0][1] },
                zoom: 7,
                mapTypeId: "roadmap",
                mapTypeControl: false,
                fullscreenControl: false,
                streetViewControl: false,
                scrollwheel: false,
                gestureHandling: "cooperative",
            });
            const overlays = [];
            let activeInfoWindow = null;
            const bounds = new maps.LatLngBounds();
            const path = coordinates.map(([lat, lng]) => ({ lat, lng }));
            path.forEach((point) => bounds.extend(point));

            const drawFallbackPolylines = () => {
                path.slice(0, -1).forEach((from, index) => {
                    overlays.push(new maps.Polyline({
                        path: [from, path[index + 1]],
                        geodesic: true,
                        strokeColor: "#8b5e1d",
                        strokeOpacity: 0.9,
                        strokeWeight: 5,
                        icons: [{
                            icon: {
                                path: maps.SymbolPath.FORWARD_CLOSED_ARROW,
                                scale: 4,
                                strokeColor: "#8b5e1d",
                                strokeOpacity: 1,
                                fillColor: "#8b5e1d",
                                fillOpacity: 1,
                            },
                            offset: "50%",
                        }],
                        map,
                    }));
                });
            };

            if (path.length > 1 && maps.DirectionsService && maps.DirectionsRenderer) {
                const directionsService = new maps.DirectionsService();
                const directionsRenderer = new maps.DirectionsRenderer({
                    map,
                    suppressMarkers: true,
                    preserveViewport: true,
                    polylineOptions: {
                        strokeColor: "#8b5e1d",
                        strokeOpacity: 0.9,
                        strokeWeight: 5,
                    },
                });
                overlays.push(directionsRenderer);
                directionsService.route({
                    origin: path[0],
                    destination: path[path.length - 1],
                    waypoints: path.slice(1, -1).map((location) => ({ location, stopover: true })),
                    travelMode: maps.TravelMode.DRIVING,
                }, (result, status) => {
                    if (cancelled) return;
                    if (status === "OK" && result) {
                        directionsRenderer.setDirections(result);
                    } else {
                        directionsRenderer.setMap(null);
                        drawFallbackPolylines();
                    }
                });
            } else {
                drawFallbackPolylines();
            }

            path.forEach((position, index) => {
                const marker = new maps.Marker({
                    map,
                    position,
                    title: `${index + 1}. ${stops[index].city}`,
                    label: { text: String(index + 1), color: "#ffffff", fontSize: "10px", fontWeight: "700" },
                    icon: {
                        path: maps.SymbolPath.CIRCLE,
                        scale: 10,
                        fillColor: "#35694c",
                        fillOpacity: 1,
                        strokeColor: "#fffdf8",
                        strokeWeight: 3,
                    },
                });
                const info = buildStopPopup({
                    stop: stops[index],
                    index,
                    stops,
                    legDistances,
                    cumulativeDistances,
                });
                const infoWindow = new maps.InfoWindow({ content: info });
                marker.addListener("click", () => {
                    if (activeInfoWindow && activeInfoWindow !== infoWindow) activeInfoWindow.close();
                    activeInfoWindow = infoWindow;
                    infoWindow.open({ map, anchor: marker });
                });
                overlays.push(marker, infoWindow);
            });

            map.addListener("click", () => {
                if (activeInfoWindow) {
                    activeInfoWindow.close();
                    activeInfoWindow = null;
                }
            });

            map.fitBounds(bounds, 40);
            setMapStatus({ state: "ready", message: "" });
            cleanupMap = () => {
                overlays.forEach((overlay) => {
                    if (typeof overlay.setMap === "function") overlay.setMap(null);
                    if (typeof overlay.close === "function") overlay.close();
                });
                maps.event.clearInstanceListeners(map);
            };
        }).catch((error) => {
            if (!cancelled) setMapStatus({ state: "error", message: error.message || "Google Maps could not be loaded." });
        });

        return () => {
            cancelled = true;
            cleanupMap();
        };
    }, [stops, coordinates, legDistances, cumulativeDistances]);

    return (
        <div className="route-map route-map--google" role="region" aria-label={`Google map route from ${stops[0]?.city} through ${stops.slice(1).map((stop) => stop.city).join(", ")}`}>
            <div className="route-map__canvas" ref={mapElementRef} />
            {mapStatus.state !== "ready" && <div className="route-map__status" role={mapStatus.state === "error" ? "alert" : "status"}><strong>{mapStatus.state === "missing" ? "Google Maps setup required" : "Google Maps unavailable"}</strong><span>{mapStatus.message}</span></div>}
            <div className="route-map__legend"><span><i className="route-map__legend-dot" /> Planned route · arrows show direction</span><span>{stops.length} stops · {stops.reduce((total, stop) => total + stop.days, 0)} days · {totalDistance} km</span></div>
        </div>
    );
}

function ItineraryPage({ user, destinationId, planId }) {
    const [destination, setDestination] = useState(null);
    const [plan, setPlan] = useState(null);
    const [status, setStatus] = useState({ message: "Loading your itinerary…", state: "info" });
    const [confirmed, setConfirmed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        Promise.all([explorationService.getDestination(destinationId), explorationService.getPlan(destinationId, planId)]).then(([destinationResponse, planResponse]) => {
            if (cancelled) return;
            if (!destinationResponse.data || !planResponse.data) throw new Error("That itinerary is no longer available.");
            setDestination(destinationResponse.data);
            setPlan(planResponse.data);
            setStatus({ message: "", state: "info" });
        }).catch((error) => {
            if (!cancelled) setStatus({ message: error.message || "This itinerary could not be loaded.", state: "error" });
        });
        return () => { cancelled = true; };
    }, [destinationId, planId]);

    return (
        <div className="portal-shell portal-shell--itinerary" style={{ "--portal-bg-image": `url("${destination?.image || "/static/images/india/kerala.jpg"}")` }}>
            <PortalHeader user={user} />
            <main className="itinerary-page page-width" aria-labelledby="itinerary-title">
                <a className="back-link" href="#/explore">&larr; Back to all destinations</a>
                <Status message={status.message} state={status.state} />
                {plan && destination && <>
                    <section className="itinerary-intro"><div><span className="eyebrow">{destination.name} · {plan.duration}</span><h1 id="itinerary-title">{plan.title}</h1><p>{plan.summary}</p></div><div className="itinerary-intro__meta"><strong>{plan.price}</strong><span>per traveller, from</span></div></section>
                    <section className="itinerary-critical" aria-labelledby="critical-title"><div className="section-heading"><div><span className="eyebrow">The useful details</span><h2 id="critical-title">Everything in one view.</h2></div><p>Follow the route, see where you will stay and know what each travel day is designed to feel like.</p></div><div className="itinerary-info-grid"><div className="itinerary-info-card"><h3>Travel plan</h3><ol>{plan.stops.map((stop) => <li key={`${stop.city}-travel`}><b>{stop.city}</b><span>{stop.days} {stop.days === 1 ? "day" : "days"}</span></li>)}</ol></div><div className="itinerary-info-card"><h3>Places of stay</h3><ul>{plan.stops.map((stop) => <li key={`${stop.city}-stay`}><b>{stop.city}</b><span>{stop.stay}</span></li>)}</ul></div><div className="itinerary-info-card"><h3>Important points</h3><ul>{plan.importantPoints.map((point) => <li key={point}>{point}</li>)}</ul></div><div className="itinerary-info-card"><h3>Commuting schedule</h3><ul>{plan.commuteSchedule.map((commute) => <li key={commute}>{commute}</li>)}</ul></div></div></section>
                    <section className="itinerary-route" aria-labelledby="route-title"><div className="section-heading"><div><span className="eyebrow">Your journey at a glance</span><h2 id="route-title">The road between the moments.</h2></div><p>Each numbered point is a planned stop. The connecting line is your route through the region.</p></div><RouteMap stops={plan.stops} /><div className="route-stop-list">{plan.stops.map((stop, index) => <div key={`${stop.city}-stop`}><span>{String(index + 1).padStart(2, "0")}</span><b>{stop.city}</b><small>{stop.commute}</small></div>)}</div></section>
                    <section className="confirm-plan"><div><span className="eyebrow">Ready when you are</span><h2>Keep this route close.</h2><p>Confirming saves this plan to your travel preview so we can shape the next conversation around it.</p></div><div><button className="button-primary confirm-plan__button" type="button" onClick={() => setConfirmed(true)}>{confirmed ? "Plan saved" : "Confirm this plan"}<span aria-hidden="true">&rarr;</span></button>{confirmed && <p className="confirm-plan__success" role="status">Your {plan.duration} {destination.name} plan is saved in this demo preview.</p>}</div></section>
                </>}
            </main>
        </div>
    );
}

function Footer() {
    return <footer className="site-footer" id="footer"><div className="footer-inner page-width"><a className="footer-brand" href="#top">SOLSTICE TRAVEL CO.</a><span>Go well. Come back different.</span><nav className="footer-links" aria-label="Footer navigation"><a href="#journeys">Journeys</a><a href="#about">Our story</a><a href="mailto:hello@solsticetravel.example">Say hello</a></nav></div></footer>;
}

export default function App() {
    const [route, setRoute] = useState(getRoute);
    // Always begin at the login gate on a fresh page load. The authenticated
    // traveller remains available while the current app session is open.
    const [traveller, setTraveller] = useState(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [selectedDestination, setSelectedDestination] = useState("");
    const [globalError, setGlobalError] = useState("");

    useEffect(() => {
        const handleHashChange = () => setRoute(getRoute());
        const handleUnauthorized = () => {
            setGlobalError("Your session expired. Please complete the landing-page form again.");
            goTo("#/");
        };
        const handleError = () => setGlobalError("Something went wrong while loading this page. Please refresh and try again.");
        window.addEventListener("hashchange", handleHashChange);
        window.addEventListener("solstice:unauthorized", handleUnauthorized);
        window.addEventListener("error", handleError);
        window.addEventListener("unhandledrejection", handleError);
        return () => {
            window.removeEventListener("hashchange", handleHashChange);
            window.removeEventListener("solstice:unauthorized", handleUnauthorized);
            window.removeEventListener("error", handleError);
            window.removeEventListener("unhandledrejection", handleError);
        };
    }, []);

    const landingPage = (
        <div className="landing-page">
            <div className="landing-waves" aria-hidden="true"><span className="landing-wave landing-wave--green" /><span className="landing-wave landing-wave--white" /><span className="landing-wave landing-wave--yellow" /></div>
            <div className="landing-content">
                {globalError && <div className="site-alert" role="alert">{globalError}</div>}
                <main id="main-content"><Hero menuOpen={menuOpen} setMenuOpen={setMenuOpen} /><Journeys onSelect={setSelectedDestination} /><Story /><InquiryForm selectedDestination={selectedDestination} onTravellerSaved={setTraveller} /><AboutUs /></main>
                <Footer />
            </div>
        </div>
    );

    // The login screen is the entry point for every route. Once authenticated,
    // users can continue to the existing landing page or directly to a route.
    if (!traveller) {
        return <LoginPage onLogin={(user) => { setTraveller(user); goTo("#/"); }} notice={route.name !== "login" ? "Sign in to continue to Solstice Travel Co." : ""} />;
    }
    if (route.name === "login") return <LoginPage onLogin={setTraveller} />;
    if (route.name === "explore") return <ExplorePage user={traveller} />;
    if (route.name === "itinerary") return <ItineraryPage user={traveller} destinationId={route.destinationId} planId={route.planId} />;
    return landingPage;
}

function Hero({ menuOpen, setMenuOpen }) {
    const [activeSlide, setActiveSlide] = useState(0);

    useEffect(() => {
        const timer = window.setInterval(() => setActiveSlide((current) => (current + 1) % slides.length), 6500);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <section className="hero" aria-label="Featured journeys">
            <div className="hero__slides" aria-live="off">
                {slides.map((slide, index) => <div className={`hero__slide${index === activeSlide ? " hero__slide--active" : ""}`} role="img" aria-label={slide.label} aria-hidden={index !== activeSlide} key={slide.image}><img src={slide.image} alt="" aria-hidden="true" /></div>)}
            </div>
            <div className="hero__shade" aria-hidden="true" />
            <Header menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
            <div className="hero__content page-width" id="top"><span className="eyebrow">Made for the moments in between</span><h1>The world is<br />better <em>elsewhere.</em></h1><p className="hero__intro">Thoughtful journeys for curious people. Find your own kind of far away, with every detail taken care of.</p><div className="hero__actions"><a className="button-primary" href="#journeys">Explore our journeys <span aria-hidden="true">&rarr;</span></a><span className="hero__note"><strong>Small groups.</strong> Big, beautiful days.</span></div></div>
            <div className="hero__bottom" aria-hidden="true"><span className="hero__bottom-line" /> Follow the feeling</div>
            <div className="carousel-controls" aria-label="Slideshow controls"><button className="carousel-arrow" type="button" onClick={() => setActiveSlide((activeSlide - 1 + slides.length) % slides.length)} aria-label="Previous slide">&lsaquo;</button><div className="carousel-dots" aria-label="Choose a slide">{slides.map((slide, index) => <button className="carousel-dot" type="button" key={slide.image} onClick={() => setActiveSlide(index)} aria-label={`Show slide ${index + 1}`} aria-current={index === activeSlide} />)}</div><button className="carousel-arrow" type="button" onClick={() => setActiveSlide((activeSlide + 1) % slides.length)} aria-label="Next slide">&rsaquo;</button></div>
        </section>
    );
}
