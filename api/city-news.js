export default async function handler(req, res) {

    const city = req.query.city;

    if (!city) {
        return res.status(400).json({
            error: "City name is required."
        });
    }

    const API_KEY = process.env.THENEWSAPI_KEY;

    if (!API_KEY) {
        console.error("THENEWSAPI_KEY is missing.");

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
            search: city,
            search_fields: "title,description,keywords",
            language: "en",
            limit: "20",
            sort: "published_at",
        }).toString();

        const response = await fetch(url);

        const responseText = await response.text();

        let data;

        try {
            data = JSON.parse(responseText);
        } catch {
            throw new Error(
                `News API returned an invalid response. HTTP status: ${response.status}`
            );
        }

        if (!response.ok) {

            console.error(
                "TheNewsAPI error:",
                response.status,
                data
            );

            return res.status(502).json({
                error: "TheNewsAPI rejected the request.",
                status: response.status,
                details: data
            });
        }

        const headlines = (data.data || [])
            .map(article => article.title)
            .filter(Boolean)
            .slice(0, 6);

        return res.status(200).json({
            headlines: headlines
        });

    } catch (error) {

        console.error("News function error:", error);

        return res.status(500).json({
            error: "Could not retrieve news.",
            details: error.message
        });
    }
}