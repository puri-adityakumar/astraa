import {
  Key, Hash, Type, DollarSign, Music, Image as ImageIcon, Ruler, Calculator, Code,
  FileJson, Database, Terminal, Binary, FileText, Clock3, type LucideIcon,
} from "lucide-react";

export type ToolCategory = {
  name: string
  items: Tool[]
}

export type Tool = {
  name: string
  description: string
  path: string
  icon: LucideIcon
  wip?: boolean
  comingSoon?: boolean
}

export const toolCategories: ToolCategory[] = [
  {
    name: "Utilities",
    items: [
      {
        name: 'Password Generator',
        description: 'Create strong, secure passwords',
        path: '/tools/password',
        icon: Key
      },
      {
        name: 'Hash Generator',
        description: 'Generate various hash outputs',
        path: '/tools/hash',
        icon: Hash
      },
      {
        name: "Unix Time Converter",
        description:
          "Convert Unix timestamps (seconds or milliseconds) to ISO 8601 and back. Try /epoch.",
        path: "/tools/epoch",
        icon: Clock3,
      },
      {
        name: 'Lorem Ipsum Generator',
        description: 'Generate lorem ipsum placeholder text locally',
        path: '/tools/text',
        icon: Type
      },
      {
        name: 'Currency Converter',
        description: "Convert with online exchange rates",
        path: '/tools/currency',
        icon: DollarSign
      },
      {
        name: 'Image Resizer',
        description: 'Resize images easily',
        path: '/tools/image',
        icon: ImageIcon
      },
      {
        name: 'Unit Converter',
        description: 'Convert between various units',
        path: '/tools/units',
        icon: Ruler
      },
      {
        name: 'Calculator',
        description: 'Scientific calculator with advanced functions',
        path: '/tools/calculator',
        icon: Calculator
      },
      {
        name: 'Markdown Viewer',
        description: 'Drop a markdown file to view, edit, and export',
        path: '/tools/markdown',
        icon: FileText
      },
      {
        name: "Lofi Focus Studio",
        description: "Focus timer, session tasks and optional locally generated audio",
        path: "/tools/music",
        icon: Music,
      },

    ]
  },
  {
    name: "Developer Tools",
    items: [
      {
        name: 'Base64 Encoder/Decoder',
        description: 'Encode and decode Base64 strings',
        path: '/tools/base64',
        icon: Binary
      },
      {
        name: 'Code Snippet Generator',
        description: 'Generate beautiful code and screenshot images',
        path: '/tools/snippet-generator',
        icon: Code,
      },
      {
        name: 'JSON Editor',
        description: 'Edit, format, convert and generate types — up to 50 MB',
        path: '/tools/json',
        icon: FileJson,
      },
      {
        name: "SQL Formatter",
        description: "Format one SQL statement and check for basic syntax issues without running it",
        path: "/tools/sql",
        icon: Database,
      },
      {
        name: 'Regex Tester',
        description: 'Test and validate regular expressions',
        path: '/tools/regex',
        icon: Terminal
      }
    ]
  }
]

// Flatten all tools for search
export const tools = toolCategories.flatMap(category => category.items)
