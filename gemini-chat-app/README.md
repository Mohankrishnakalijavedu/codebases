# Gemini Desk

A small React chat application powered by Google's Gemini API. It uses React from a CDN, so there is no build step or package install.

## Run locally

From this folder, start any static web server. For example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000` in a browser with internet access.

## Connect Gemini

1. Select **Add API key** in the app.
2. Create a key in [Google AI Studio](https://aistudio.google.com/app/apikey) and paste it into the dialog.
3. Start chatting. The app calls the Gemini 2.5 Flash `generateContent` endpoint.

The API key is kept only in the page's memory; it is not saved to local storage or committed to this repository. Prompts are sent to Google's Gemini API, and current API availability and free-tier limits depend on your Google AI Studio account and region.
