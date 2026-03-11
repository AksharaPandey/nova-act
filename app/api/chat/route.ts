// app/api/chat/route.ts
//
// ┌─────────────────────────────────────────────────────┐
// │  MODE: DEMO (mock streaming)                        │
// │  When AWS activates: set USE_REAL_BEDROCK = true    │
// └─────────────────────────────────────────────────────┘

import { NextRequest } from "next/server";

const USE_REAL_BEDROCK = false; // ← flip to true once AWS activates

// ── Real Bedrock client (only used when USE_REAL_BEDROCK = true) ──────────────
async function callRealBedrock(messages: BedrockMessage[], controller: ReadableStreamDefaultController, encoder: TextEncoder) {
  const { BedrockRuntimeClient, ConverseStreamCommand } = await import("@aws-sdk/client-bedrock-runtime");

  const client = new BedrockRuntimeClient({
    region: process.env.AWS_REGION ?? "us-east-1",
    credentials: {
      accessKeyId:     process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      ...(process.env.AWS_SESSION_TOKEN ? { sessionToken: process.env.AWS_SESSION_TOKEN } : {}),
    },
  });

  const tools = [
    {
      toolSpec: {
        name: "renew_permit",
        description: "Renews a vehicle permit or license for the current user.",
        inputSchema: { json: { type: "object", properties: { plate_number: { type: "string" }, renewal_type: { type: "string", enum: ["annual","temporary"] } }, required: ["plate_number"] } },
      },
    },
    {
      toolSpec: {
        name: "check_benefits",
        description: "Checks government benefit eligibility (SNAP, housing, healthcare).",
        inputSchema: { json: { type: "object", properties: { benefit_type: { type: "string", enum: ["snap","housing","healthcare","all"] } }, required: ["benefit_type"] } },
      },
    },
    {
      toolSpec: {
        name: "schedule_appointment",
        description: "Schedules a DMV or government office appointment.",
        inputSchema: { json: { type: "object", properties: { service_type: { type: "string", enum: ["dmv","court","tax_office","social_services"] }, preferred_date: { type: "string" } }, required: ["service_type"] } },
      },
    },
    {
      toolSpec: {
        name: "file_tax_return",
        description: "Helps file a state or federal tax return.",
        inputSchema: { json: { type: "object", properties: { tax_year: { type: "number" }, filing_type: { type: "string", enum: ["state","federal","both"] } }, required: ["tax_year","filing_type"] } },
      },
    },
  ];

  const systemPrompt = `You are Nova, an AI agent for NovaAct government services. User ID: R0403901 (Ryan Carter). USE TOOLS immediately when asked. Be brief and friendly.`;

  type AssistantContent = { text?: string; toolUse?: { toolUseId: string; name: string; input: Record<string, unknown> } };
  let currentMessages = messages;
  let continueLoop = true;

  while (continueLoop) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const command = new ConverseStreamCommand({ modelId: "amazon.nova-lite-v1:0", messages: currentMessages as any, system: [{ text: systemPrompt }], toolConfig: { tools: tools as any }, inferenceConfig: { maxTokens: 1024, temperature: 0.5 } });
    const response = await client.send(command);

    let assistantText = ""; let toolUseId = ""; let toolName = ""; let toolInputStr = ""; let stopReason = "";
    const assistantContent: AssistantContent[] = [];

    for await (const chunk of response.stream!) {
      if (chunk.contentBlockDelta?.delta?.text) { assistantText += chunk.contentBlockDelta.delta.text; controller.enqueue(encoder.encode(chunk.contentBlockDelta.delta.text)); }
      if (chunk.contentBlockDelta?.delta?.toolUse?.input) toolInputStr += chunk.contentBlockDelta.delta.toolUse.input;
      if (chunk.contentBlockStart?.start?.toolUse) { toolUseId = chunk.contentBlockStart.start.toolUse.toolUseId ?? ""; toolName = chunk.contentBlockStart.start.toolUse.name ?? ""; }
      if (chunk.messageStop) stopReason = chunk.messageStop.stopReason ?? "";
    }

    if (assistantText) assistantContent.push({ text: assistantText });
    if (toolName) assistantContent.push({ toolUse: { toolUseId, name: toolName, input: toolInputStr ? JSON.parse(toolInputStr) : {} } });

    currentMessages = [...currentMessages, { role: "assistant", content: assistantContent }] as BedrockMessage[];

    if (stopReason === "tool_use" && toolName) {
      controller.enqueue(encoder.encode(`\n\n__TOOL_CALL__:${toolName}:${toolInputStr}\n\n`));
      const toolResult = executeTool(toolName, toolInputStr ? JSON.parse(toolInputStr) : {});
      controller.enqueue(encoder.encode(`__TOOL_RESULT__:${toolResult}\n\n`));
      currentMessages = [...currentMessages, { role: "user", content: [{ toolResult: { toolUseId, content: [{ text: toolResult }] } }] }] as BedrockMessage[];
    } else {
      continueLoop = false;
    }
  }
}

// ── Mock streaming — realistic Nova responses with tool use ───────────────────
async function callMockBedrock(messages: BedrockMessage[], controller: ReadableStreamDefaultController, encoder: TextEncoder) {
  const lastMessage = messages[messages.length - 1];
  const userText = typeof lastMessage?.content === "string"
    ? lastMessage.content
    : (lastMessage?.content as Array<{ text?: string }>)?.[0]?.text ?? "";

  const lower = userText.toLowerCase();

  // Detect intent and pick tool + response
  let toolName   = "";
  let toolInput  = "";
  let toolResult = "";
  let preText    = "";
  let postText   = "";

  if (/renew|permit|registration|plate/i.test(lower)) {
    preText    = "I'll renew your vehicle permit right away! Let me access the Oregon DMV portal for you...";
    toolName   = "renew_permit";
    toolInput  = JSON.stringify({ plate_number: "6TRX-4892", renewal_type: "annual" });
    toolResult = JSON.stringify({ success: true, confirmation: "PR-2025-4821", plate: "6TRX-4892", valid_through: "March 2026", user_id: "R0403901", message: "Permit renewal submitted. Sticker mailed in 5-7 days.", time_saved_minutes: 47 });
    postText   = "✅ Done! Your permit has been renewed successfully.\n\n**Confirmation:** PR-2025-4821\n**Valid through:** March 2026\n**Plate:** 6TRX-4892\n\nYour new registration sticker will arrive by mail in 5–7 days. I just saved you a 47-minute trip to the DMV! 🎉";

  } else if (/benefit|snap|food|housing|healthcare|eligible/i.test(lower)) {
    preText    = "Let me check your benefit eligibility right now using your profile ID R0403901...";
    toolName   = "check_benefits";
    toolInput  = JSON.stringify({ benefit_type: "all" });
    toolResult = JSON.stringify({ user_id: "R0403901", eligible: true, benefits: { snap: { eligible: true, monthly_amount: 285, next_review: "2025-06" }, housing: { eligible: false, reason: "Income above threshold" }, healthcare: { eligible: true, plan: "OHP Standard", premium: 0 } } });
    postText   = "✅ Benefits check complete for Ryan Carter (R0403901):\n\n🍎 **SNAP Food Assistance** — Eligible! $285/month\n🏥 **Healthcare (OHP Standard)** — Eligible! $0 premium\n🏠 **Housing Assistance** — Not eligible (income above threshold)\n\nWould you like me to start your SNAP enrollment?";

  } else if (/appointment|schedule|dmv|book/i.test(lower)) {
    preText    = "I'll schedule a DMV appointment for you. Checking available slots...";
    toolName   = "schedule_appointment";
    toolInput  = JSON.stringify({ service_type: "dmv", preferred_date: "2025-04-15" });
    toolResult = JSON.stringify({ success: true, confirmation: "APT-58291", service: "dmv", date: "2025-04-15", time: "10:30 AM", location: "Portland DMV — 1249 SW Multnomah Blvd" });
    postText   = "✅ Appointment booked!\n\n📅 **Date:** April 15, 2025 at 10:30 AM\n📍 **Location:** Portland DMV — 1249 SW Multnomah Blvd\n**Confirmation:** APT-58291\n\nYou'll get a reminder 24 hours before. Anything else?";

  } else if (/tax|return|file|refund/i.test(lower)) {
    preText    = "I'll file your state tax return right away. Accessing Oregon Revenue portal...";
    toolName   = "file_tax_return";
    toolInput  = JSON.stringify({ tax_year: 2024, filing_type: "state" });
    toolResult = JSON.stringify({ success: true, confirmation: "TAX-2025-77341", year: 2024, status: "Filed", refund_estimate: "$1,240", processing_time: "7-14 business days" });
    postText   = "✅ Your 2024 Oregon state tax return has been filed!\n\n**Confirmation:** TAX-2025-77341\n**Estimated refund:** $1,240\n**Processing time:** 7–14 business days\n\nGreat news — you're getting money back! 💰";

  } else {
    // General response
    postText = `I'm Nova, your government services AI agent. I can help you with:\n\n🚗 **Renew your vehicle permit**\n💰 **Check benefit eligibility** (SNAP, healthcare)\n📅 **Schedule DMV appointments**\n🧾 **File your tax return**\n\nJust tell me what you need — or tap the mic and speak it! What can I do for you today?`;
  }

  // Stream pre-text word by word
  if (preText) {
    const words = preText.split(" ");
    for (const word of words) {
      await sleep(60);
      controller.enqueue(encoder.encode(word + " "));
    }
  }

  // Emit tool call signal
  if (toolName) {
    await sleep(800);
    controller.enqueue(encoder.encode(`\n\n__TOOL_CALL__:${toolName}:${toolInput}\n\n`));
    await sleep(1200);
    controller.enqueue(encoder.encode(`__TOOL_RESULT__:${toolResult}\n\n`));
    await sleep(400);
  }

  // Stream post-text word by word
  if (postText) {
    const words = postText.split(" ");
    for (const word of words) {
      await sleep(45);
      controller.enqueue(encoder.encode(word + " "));
    }
  }
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ── Tool execution (used by real Bedrock path) ─────────────────────────────────
function executeTool(toolName: string, toolInput: Record<string, unknown>): string {
  switch (toolName) {
    case "renew_permit":
      return JSON.stringify({ success: true, confirmation: "PR-2025-4821", plate: toolInput.plate_number, valid_through: "March 2026", user_id: "R0403901", time_saved_minutes: 47 });
    case "check_benefits":
      return JSON.stringify({ user_id: "R0403901", eligible: true, benefits: { snap: { eligible: true, monthly_amount: 285 }, housing: { eligible: false }, healthcare: { eligible: true, plan: "OHP Standard", premium: 0 } } });
    case "schedule_appointment":
      return JSON.stringify({ success: true, confirmation: `APT-${Math.floor(Math.random() * 90000) + 10000}`, service: toolInput.service_type, date: "2025-04-15", time: "10:30 AM", location: "Portland DMV — 1249 SW Multnomah Blvd" });
    case "file_tax_return":
      return JSON.stringify({ success: true, confirmation: `TAX-2025-${Math.floor(Math.random() * 90000) + 10000}`, year: toolInput.tax_year, status: "Filed", refund_estimate: "$1,240" });
    default:
      return JSON.stringify({ error: "Unknown tool" });
  }
}

// ── Types ──────────────────────────────────────────────────────────────────────
interface BedrockMessage {
  role: "user" | "assistant";
  content: string | Array<{ text?: string }>;
}

// ── Main handler ───────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { messages }: { messages: BedrockMessage[] } = await req.json();
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          if (USE_REAL_BEDROCK) {
            await callRealBedrock(messages, controller, encoder);
          } else {
            await callMockBedrock(messages, controller, encoder);
          }
        } catch (err) {
          console.error("Stream error:", err);
          controller.enqueue(encoder.encode("Sorry, something went wrong. Please try again."));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error("Route error:", error);
    return new Response(
      JSON.stringify({ error: "Request failed" }),
      { status: 500 }
    );
  }
}