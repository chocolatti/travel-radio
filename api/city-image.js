
export default {
    async fetch(request) {
        const { searchParams } = new URL(request.url);
        const city = searchParams.get("city");

        if (!city) {
            return Response.json(
                { error: "Please provide a city name." },
                { status: 400 }
            );
        }

        const API_KEY = process.env.UNSPLASH_ACCESS_KEY;

        if (!API_KEY) {
            return Response.json(
                { error: "Unsplash API key is not configured." },
                { status: 500 }
            );
        }

        try {
            const url = new URL(
                "https://api.unsplash.com/search/photos"
            );

            url.search = new URLSearchParams({
                query: city,
                per_page: "1",
                orientation: "landscape"
            });

            const response = await fetch(url, {
                headers: {
                    Authorization: `Client-ID ${API_KEY}`
                }
            });

            if (!response.ok) {
                throw new Error("Unsplash request failed.");
            }

            const data = await response.json();

            if (!data.results || data.results.length === 0) {
                return Response.json(
                    { error: "No image found for this city." },
                    { status: 404 }
                );
            }

            const photo = data.results[0];

            return Response.json({
                image: photo.urls.regular,
                photographer: photo.user.name,
                photographerLink: photo.user.links.html,
                photoLink: photo.links.html
            });

        } catch (error) {
            return Response.json(
                { error: "Could not retrieve the city image." },
                { status: 500 }
            );
        }
    }
};
