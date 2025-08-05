const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { OpenAI } = require('openai');

dotenv.config();
const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

// Mock mode toggle
const useMock = process.env.USE_MOCK_OPENAI === 'true';
const hasApiKey = !!process.env.OPENAI_API_KEY;

if (!hasApiKey && !useMock) {
  console.error('❌ Missing OpenAI API Key and mock mode is disabled.');
  process.exit(1);
}

// Initialize OpenAI if key is present
let openai = null;
if (hasApiKey) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
  console.log('✅ OpenAI client initialized');
}

// === Generate Code ===
app.post('/api/generate-code', async (req, res) => {
  const { prompt } = req.body;
  console.log('📥 Received prompt to generate code:', prompt);

  if (!prompt || prompt.trim() === '') {
    return res.status(400).json({ error: 'Prompt cannot be empty.' });
  }

  if (useMock) {
    console.log('🧪 Using mock response for /generate-code');
    return res.json({
      code: `
        <!DOCTYPE html>
        <html>
        <head><title>Mock Portfolio</title></head>
        <body style="font-family: sans-serif; padding: 20px;">
          <h1>🔧 Mock Portfolio</h1>
          <p>This site was generated in mock mode.</p>
          <p><strong>Prompt:</strong> ${prompt}</p>
        </body>
        </html>
      `
    });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are an expert web developer that generates complete HTML, CSS, and JS code for user web app ideas. Respond ONLY with code in a single <html> file."
        },
        {
          role: "user",
          content: `Generate a responsive website based on this idea: ${prompt}`
        }
      ],
      temperature: 0.7
    });

    const code = completion.choices[0].message.content;
    console.log('✅ Code generated successfully');
    res.json({ code });
  } catch (error) {
    console.error('❌ Error generating code:', error.message);
    res.status(500).json({ error: 'Failed to generate code.', details: error.message });
  }
});

// === Modify Code ===
app.post('/api/modify-code', async (req, res) => {
  const { code, instruction } = req.body;
  console.log('📥 Modify request received with instruction:', instruction);

  if (!code || !instruction || instruction.trim() === '') {
    return res.status(400).json({ error: 'Code and instruction are required.' });
  }

  if (useMock) {
    console.log('🧪 Using mock response for /modify-code');
    const modifiedCode = code.replace('</body>', `<p><em>🔄 Modified: ${instruction}</em></p></body>`);
    return res.json({ modifiedCode });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4", // switch to "gpt-3.5-turbo" if needed
      messages: [
        {
          role: "system",
          content: "You are an expert web developer and code editor. Modify HTML/CSS/JS code based on user instructions."
        },
        {
          role: "user",
          content: `Here's the current code:\n\n${code}\n\nPlease apply this modification:\n${instruction}`
        }
      ],
      temperature: 0.7
    });

    const modifiedCode = completion.choices[0].message.content;
    console.log('✅ Code modified successfully');
    res.json({ modifiedCode });
  } catch (error) {
    console.error('❌ Error modifying code:', error.message);
    res.status(500).json({ error: 'Failed to modify code.', details: error.message });
  }
});

// === Start Server ===
app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});
