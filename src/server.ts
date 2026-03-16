import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema
} from "@modelcontextprotocol/sdk/types.js";

import fs from "fs";
import path from "path";
import { searchQuestions } from "./services/searchService";
import { Question } from "./types";

/* ================================
   LOAD ALL QUESTIONS RECURSIVELY
================================ */

const dataDir = path.join(__dirname, "..", "src", "data");

function loadQuestions(dir: string): Question[] {
  let results: Question[] = [];

  const items = fs.readdirSync(dir);

  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      results = results.concat(loadQuestions(fullPath));
    } else if (item.endsWith(".json")) {
      const fileData: Question[] = JSON.parse(
        fs.readFileSync(fullPath, "utf-8")
      );
      results = results.concat(fileData);
    }
  }

  return results;
}

const questions: Question[] = loadQuestions(dataDir);

console.error(`Loaded ${questions.length} total questions.`);

/* ================================
   MCP SERVER SETUP
================================ */

const server = new Server(
  {
    name: "assam-pyq-mcp",
    version: "1.1.0"
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

/* ================================
   LIST TOOLS
================================ */

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "search_pyq",
        description: "Search Assam government exam PYQ questions",
        inputSchema: {
          type: "object",
          properties: {
            keyword: { type: "string" },
            exam: { type: "string" },
            year: { type: "number" },   // ✅ ADDED
            language: {
              type: "string",
              enum: ["en", "as"]
            },
            limit: { type: "number" }
          },
          required: ["keyword"]
        }
      }
    ]
  };
});

/* ================================
   CALL TOOL
================================ */

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== "search_pyq") {
    throw new Error("Tool not found");
  }

  const {
    keyword,
    exam,
    year,            // ✅ ADDED
    language = "en",
    limit = 5
  } = request.params.arguments as {
    keyword: string;
    exam?: string;
    year?: number;   // ✅ ADDED
    language?: "en" | "as";
    limit?: number;
  };

  const results = searchQuestions(
    questions,
    keyword,
    exam,
    year,     // ✅ PASSED
    limit
  );

  const formatted = results.map((q) => ({
    id: q.id,
    exam: q.exam,
    year: q.year,
    subject: q.subject,
    question: language === "as" ? q.question_as : q.question_en,
    options: language === "as" ? q.options_as : q.options_en,
    correct_index: q.correct_index,
    explanation:
      language === "as" ? q.explanation_as : q.explanation_en,
    verified: q.verified,
    source: q.source,
    set: q.set
  }));

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({ results: formatted }, null, 2)
      }
    ]
  };
});

/* ================================
   START SERVER
================================ */

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main();