const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
require("dotenv").config();
app.use(cors());

let accessToken = process.env.ACCESS_TOKEN;
let refreshToken = process.env.REFRESH_TOKEN;

async function refreshAccessToken() {
    const response = await axios.post(
        `${process.env.BYNDER_DOMAIN}/v6/authentication/oauth2/token`,
        new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: refreshToken,
            client_id: process.env.CLIENT_ID,
            client_secret: process.env.CLIENT_SECRET
        }),
        {
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            }
        }
    );

    accessToken = response.data.access_token;
    return accessToken;
}

app.get("/api/users", async (req, res) => {
    try {
        const response = await axios.get(
            `${process.env.BYNDER_DOMAIN}/api/v4/users/?includeInActive=true&limit=10&page=1`,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            }
        );

        res.json(response.data);

    } catch (error) {

        if (error.response?.status === 401) {

            try {
                await refreshAccessToken();

                const retry = await axios.get(
                    `${process.env.BYNDER_DOMAIN}/api/v4/users/?includeInActive=true&limit=10&page=1`,
                    {
                        headers: {
                            Authorization: `Bearer ${accessToken}`
                        }
                    }
                );

                return res.json(retry.data);

            } catch (refreshError) {
                return res.status(500).json({
                    error: "Unable to refresh token"
                });
            }
        }

        res.status(500).json(error.message);
    }
});

app.listen(5000, () => {
    console.log("Server running on port 5000");
});