# n8n Workflows for Operations Management System

Automation workflows to track project activity and send notifications.

---

## Workflows Included

| Workflow | Description |
|----------|-------------|
| `github-commit-notifier.json` | Get notified on Slack/Discord when code is pushed to main |
| `daily-project-summary.json` | Daily summary of commits at 9am (Mon-Fri) |

---

## Quick Setup

### Step 1: Get n8n Running

**Option A: n8n Cloud (Easiest)**
1. Go to [n8n.io](https://n8n.io)
2. Sign up for free account
3. You're ready to import workflows

**Option B: Self-Host with Docker**
```bash
docker run -it --rm \
  --name n8n \
  -p 5678:5678 \
  -v ~/.n8n:/home/node/.n8n \
  n8nio/n8n
```
Then open http://localhost:5678

---

### Step 2: Import a Workflow

1. In n8n, click **"Add workflow"** → **"Import from File"**
2. Select one of the JSON files from this folder
3. Click **"Import"**

---

### Step 3: Configure Credentials

#### For GitHub (required for daily summary):
1. Go to GitHub → Settings → Developer settings → Personal access tokens
2. Generate a token with `repo` scope
3. In n8n, go to **Settings → Credentials → Add Credential**
4. Select **"Header Auth"**
5. Name: `GitHub Token`
6. Header Name: `Authorization`
7. Header Value: `Bearer YOUR_TOKEN_HERE`

#### For Slack:
1. Go to [api.slack.com/apps](https://api.slack.com/apps)
2. Create new app → "From scratch"
3. Go to **Incoming Webhooks** → Enable
4. Add webhook to workspace → Select channel
5. Copy the webhook URL

#### For Discord:
1. Go to your Discord server
2. Right-click channel → Edit Channel → Integrations → Webhooks
3. Create webhook → Copy URL

---

### Step 4: Set Environment Variables

In n8n Settings → Environment Variables, add:

| Variable | Value |
|----------|-------|
| `SLACK_WEBHOOK_URL` | Your Slack webhook URL |
| `DISCORD_WEBHOOK_URL` | Your Discord webhook URL |

---

### Step 5: Enable & Activate

1. Open the imported workflow
2. **Enable** the notification node you want (Slack or Discord)
3. Click the toggle in the top right to **Activate** the workflow
4. For the GitHub trigger, copy the webhook URL and add it to your GitHub repo settings

---

## GitHub Webhook Setup (for real-time notifications)

1. After importing, click on the "GitHub Push Trigger" node
2. Copy the **Webhook URL** shown
3. Go to GitHub repo → Settings → Webhooks → Add webhook
4. Paste the URL
5. Content type: `application/json`
6. Select events: "Just the push event"
7. Save

---

## Testing

- **GitHub Notifier**: Push a commit to main and check your Slack/Discord
- **Daily Summary**: Click "Execute Workflow" button to test manually

---

## Customization Ideas

- Change the cron schedule for daily summary (currently 9am Mon-Fri)
- Add email notifications using the "Send Email" node
- Track other events (PRs, issues, deployments)
- Add Vercel deployment notifications
- Create weekly/monthly summaries

---

## Troubleshooting

**Workflow not triggering?**
- Make sure workflow is **activated** (toggle in top right)
- Check that webhook URL is correctly added to GitHub
- Verify environment variables are set

**No notifications received?**
- Make sure Slack/Discord node is **enabled** (not greyed out)
- Test webhook URL manually with curl
- Check n8n execution logs for errors

**GitHub API rate limited?**
- Add authentication (GitHub token) to avoid rate limits
- Token needs `repo` scope for private repos

---

## Support

For n8n questions: [n8n Community](https://community.n8n.io/)





