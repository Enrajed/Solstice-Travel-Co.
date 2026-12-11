const initialJourneys = [
    {
        id: "ladakh",
        title: "Ladakh, wide open",
        country: "India",
        duration: "7 days",
        tag: "High passes & clear skies",
        type: "mountains",
        price: "₹1,85,000",
        image: "/static/images/india/ladakh.jpg",
        alt: "High mountain passes and blue skies in Ladakh",
    },
    {
        id: "rajasthan",
        title: "Rajasthan, golden",
        country: "India",
        duration: "8 days",
        tag: "Fort towns & desert sunsets",
        type: "culture",
        price: "₹1,25,000",
        image: "/static/images/india/rajasthan.jpeg",
        alt: "A sandstone fort glowing in the Rajasthan desert",
    },
    {
        id: "kerala",
        title: "Kerala, unhurried",
        country: "India",
        duration: "6 days",
        tag: "Backwaters & slow mornings",
        type: "coast",
        price: "₹95,000",
        image: "/static/images/india/kerala.jpg",
        alt: "A quiet Kerala backwater lined with coconut palms",
    },
];

let journeys = structuredClone(initialJourneys);
const inquiries = [];
const demoUsers = [
    { email: "demo@solstice.in", password: "Solstice123!", name: "Demo Traveller" },
    { email: "traveller@solstice.in", password: "India2026!", name: "India Explorer" },
];

export const seedStore = {
    async listJourneys({ query = "", type = "all" } = {}) {
        const normalizedQuery = query.trim().toLowerCase();
        const data = journeys.filter((journey) => {
            const matchesType = type === "all" || journey.type === type;
            const searchable = `${journey.title} ${journey.country} ${journey.tag}`.toLowerCase();
            return matchesType && (!normalizedQuery || searchable.includes(normalizedQuery));
        });
        return { data, meta: { source: "seed", count: data.length } };
    },
    async createInquiry(input) {
        const inquiry = { id: `demo-${Date.now()}`, ...input, createdAt: new Date().toISOString() };
        inquiries.push(inquiry);
        return { data: inquiry, meta: { source: "seed", count: inquiries.length } };
    },
    async authenticate({ email = "", password = "" } = {}) {
        const user = demoUsers.find((candidate) => candidate.email === email.trim().toLowerCase() && candidate.password === password);
        if (!user) throw new Error("Those demo credentials did not match. Please check the email and password.");
        return { data: { id: user.email, email: user.email, name: user.name }, meta: { source: "seed" } };
    },
};

export const demoCredentials = demoUsers.map(({ email, password }) => ({ email, password }));
