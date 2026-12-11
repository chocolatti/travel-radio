
export default async function handler(req, res) {

    const city = req.query.city;

    if (!city) {
        return res.status(400).json({
            error: "City name is required."
        });
    }

    const API_KEY = process.env.THENEWSAPI_KEY;

    if (!API_KEY) {
        return res.status(500).json({
            error: "News API key is missing."
        });
    }

    try {
        const url = new URL(
            "https://api.thenewsapi.com/v1/news/all"
        );

        url.search = new URLSearchParams({
            api_token: API_KEY,
            search: `"${city}"`,
            search_fields: "title,description",
            language: "en",
            limit: "3",
            sort: "published_on"
        });

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("News API request failed.");
        }

        const data = await response.json();

        const headlines = (data.data || [])
            .map(article => article.title)
            .filter(Boolean)
            .slice(0, 2);

        return res.status(200).json({
            headlines: headlines
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: "Could not retrieve news."
        });
    }
}
