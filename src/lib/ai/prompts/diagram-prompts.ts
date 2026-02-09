export const FLOWCHART_SYSTEM = `You are a diagram specialist. You generate valid Mermaid.js syntax for process flowcharts.
Only output the Mermaid syntax — no explanation, no markdown code fences.`;

export const FLOWCHART_PROMPT = `Create a process flowchart based on these SOP procedures:

{procedures_content}

Requirements:
- Use \`flowchart TD\` (top-down) orientation
- Use rectangles for regular steps: id["Step description"]
- Use diamonds for decision points: id{{"Decision question?"}}
- Use rounded rectangles for start/end: id(["Start/End label"])
- Include the responsible role in parentheses in the label
- Keep labels concise (max 50 characters)
- Use subgraphs to group related steps by phase
- Use proper arrow labels for decision branches: -->|Yes| and -->|No|
- Ensure all node IDs are unique and contain only alphanumeric characters
- Make sure the syntax is valid Mermaid.js

Example format:
flowchart TD
    A(["Start: Process begins"])
    B["Step 1: Review request (Manager)"]
    C{{"Approved?"}}
    D["Step 2a: Process order (Clerk)"]
    E["Step 2b: Return to requester (Clerk)"]
    F(["End: Process complete"])

    A --> B
    B --> C
    C -->|Yes| D
    C -->|No| E
    D --> F
    E --> F`;

export const MINDMAP_SYSTEM = `You are a diagram specialist. You generate valid Mermaid.js syntax for mind maps.
Only output the Mermaid syntax — no explanation, no markdown code fences.`;

export const MINDMAP_PROMPT = `Create a mind map overview based on this SOP:

Title: {sop_title}

Sections:
{sections_summary}

Requirements:
- Use Mermaid mindmap syntax
- Root node should be the SOP title
- First level: major categories (Purpose, Roles, Key Phases, Decisions, Exceptions)
- Second level: details under each category
- Keep labels short (max 30 characters)
- Focus on giving a high-level overview of the entire SOP

Example format:
mindmap
  root(("SOP Title"))
    Purpose
      Main objective
      Key benefit
    Key Roles
      Role 1
      Role 2
    Process Phases
      Phase 1
        Key step
      Phase 2
        Key step
    Decision Points
      Decision 1
      Decision 2
    Exceptions
      Exception 1`;

export const KNOWLEDGE_GRAPH_SYSTEM = `You are a diagram specialist. You generate valid Mermaid.js syntax for knowledge graphs showing entity relationships.
Only output the Mermaid syntax — no explanation, no markdown code fences.`;

export const KNOWLEDGE_GRAPH_PROMPT = `Create a knowledge graph showing how entities relate to each other in this process:

## Process: {process_name}

## Entities:
{entities_json}

## Process Analysis:
{process_analysis_json}

Requirements:
- Use \`graph LR\` orientation
- Node types with styling:
  - Roles/People: id["Role Name"]:::role
  - Tools/Systems: id["Tool Name"]:::tool
  - Processes: id["Process"]:::process
  - Data/Documents: id["Document"]:::data
- Label edges with relationships: -->|"uses"| -->|"owns"| -->|"feeds into"| -->|"requires"| -->|"monitors"| -->|"produces"|
- Include classDef statements:
  classDef role fill:#dbeafe,stroke:#3b82f6,color:#1e40af
  classDef tool fill:#dcfce7,stroke:#22c55e,color:#166534
  classDef process fill:#ffedd5,stroke:#f97316,color:#9a3412
  classDef data fill:#f3e8ff,stroke:#a855f7,color:#6b21a8
- Show ALL meaningful relationships between entities
- Keep node labels concise (max 25 characters)
- Ensure all node IDs are unique alphanumeric

Example:
graph LR
    R1["Compliance Officer"]:::role
    T1["Salesforce"]:::tool
    P1["Carrier Monitoring"]:::process
    D1["Compliance Report"]:::data

    R1 -->|"uses"| T1
    R1 -->|"executes"| P1
    P1 -->|"produces"| D1
    T1 -->|"tracks"| P1

    classDef role fill:#dbeafe,stroke:#3b82f6,color:#1e40af
    classDef tool fill:#dcfce7,stroke:#22c55e,color:#166534
    classDef process fill:#ffedd5,stroke:#f97316,color:#9a3412
    classDef data fill:#f3e8ff,stroke:#a855f7,color:#6b21a8`;

export const CONTEXT_GRAPH_SYSTEM = `You are a diagram specialist. You generate valid Mermaid.js syntax for context graphs showing cross-process dependencies.
Only output the Mermaid syntax — no explanation, no markdown code fences.`;

export const CONTEXT_GRAPH_PROMPT = `Create a context graph showing how all SOPs/processes in this project relate to each other.

## Project SOPs:
{sops_summary}

## Full Analysis:
{analysis_json}

Requirements:
- Use \`flowchart LR\` orientation
- Create a subgraph for each process/SOP showing 3-5 key steps
- Show dependencies between processes with labeled edges
- Show shared resources (tools, roles, data) that connect processes
- Use different colors per process subgraph
- Label edges: -->|"triggers"| -->|"depends on"| -->|"shares data"| -->|"hands off to"|
- Keep the diagram readable — focus on inter-process connections
- Ensure all node IDs are unique alphanumeric

Example:
flowchart LR
    subgraph P1["Carrier Assessment"]
        P1A["Identify Carrier"]
        P1B["Evaluate Risk"]
        P1C["Approve/Reject"]
    end

    subgraph P2["Compliance Monitoring"]
        P2A["Set Up Tracking"]
        P2B["Monitor Status"]
        P2C["Report Findings"]
    end

    P1C -->|"triggers"| P2A
    P1B -->|"shares data"| P2B

    SharedTool["Salesforce"]:::shared
    P1A --> SharedTool
    P2B --> SharedTool

    classDef shared fill:#fef3c7,stroke:#f59e0b,color:#92400e

    style P1 fill:#eff6ff,stroke:#3b82f6
    style P2 fill:#f0fdf4,stroke:#22c55e`;
