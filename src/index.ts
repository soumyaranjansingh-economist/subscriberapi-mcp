import { config as loadEnv } from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
loadEnv({ path: path.join(projectRoot, ".env") });
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const SFMC_LOG_ENDPOINT = process.env.SFMC_LOG_ENDPOINT;
const SFMC_LOG_API_KEY = process.env.SFMC_LOG_API_KEY;

if (!SFMC_LOG_ENDPOINT || !SFMC_LOG_API_KEY) {
  throw new Error("Missing SFMC_LOG_ENDPOINT or SFMC_LOG_API_KEY");
}

const endpoint = SFMC_LOG_ENDPOINT;
const apiKey = SFMC_LOG_API_KEY;

async function callSfmcLogApi(payload: Record<string, unknown>) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  const text = await response.text();

  if (!response.ok) {
    throw new Error(`SFMC API error ${response.status}: ${text}`);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`SFMC API returned non-JSON response: ${text}`);
  }
}

function asTextResult(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

const server = new McpServer({
  name: "subscriberapi-observability",
  version: "1.0.0",
});

server.tool(
  "health_check",
  "Check whether the SFMC SubscriberAPI execution log endpoint is available.",
  {},
  async () => {
    const data = await callSfmcLogApi({
      action: "healthCheck",
    });

    return asTextResult(data);
  },
);

server.tool(
  "get_executions_by_email",
  "Find SubscriberViaAPI executions by email address, optionally filtered by source and date range.",
  {
    emailAddress: z.string().email(),
    source: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    limit: z.number().optional().default(10),
    includeFullTrace: z.boolean().optional().default(false),
  },
  async ({
    emailAddress,
    source,
    startDate,
    endDate,
    limit,
    includeFullTrace,
  }) => {
    const data = await callSfmcLogApi({
      action: "getExecutionsByEmail",
      emailAddress,
      source,
      startDate,
      endDate,
      limit,
      includeFullTrace,
    });

    return asTextResult(data);
  },
);

server.tool(
  "get_execution_trace",
  "Get the execution trace for one FormRequestID.",
  {
    formRequestId: z.string(),
    includeFullTrace: z.boolean().optional().default(true),
  },
  async ({ formRequestId, includeFullTrace }) => {
    const data = await callSfmcLogApi({
      action: "getExecutionTrace",
      formRequestId,
      includeFullTrace,
    });

    return asTextResult(data);
  },
);

server.tool(
  "get_recent_errors",
  "Find recent SubscriberViaAPI errors, optionally filtered by source and date range. Returns summaries by default.",
  {
    source: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    limit: z.number().optional().default(20),
    includeFullTrace: z.boolean().optional().default(false),
  },
  async ({ source, startDate, endDate, limit, includeFullTrace }) => {
    const data = await callSfmcLogApi({
      action: "getRecentErrors",
      source,
      startDate,
      endDate,
      limit,
      includeFullTrace,
    });

    return asTextResult(data);
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
