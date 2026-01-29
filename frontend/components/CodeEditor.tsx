'use client';

import React, { useState } from 'react';
import Editor from '@monaco-editor/react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: 'python' | 'java' | 'cpp' | 'javascript';
  theme?: 'vs-dark' | 'light' | 'vs';
  readOnly?: boolean;
  height?: string;
}

const languageMap = {
  python: 'python',
  java: 'java',
  cpp: 'cpp',
  javascript: 'javascript'
};

export default function CodeEditor({
  value,
  onChange,
  language,
  theme = 'vs-dark',
  readOnly = false,
  height = '500px'
}: CodeEditorProps) {
  const [fontSize, setFontSize] = useState(14);

  const handleEditorChange = (value: string | undefined) => {
    onChange(value || '');
  };

  const increaseFontSize = () => {
    if (fontSize < 24) setFontSize(fontSize + 2);
  };

  const decreaseFontSize = () => {
    if (fontSize > 10) setFontSize(fontSize - 2);
  };

  return (
    <div className="border border-gray-700 rounded-lg overflow-hidden">
      {/* Editor Toolbar */}
      <div className="bg-gray-800 px-4 py-2 flex items-center justify-between border-b border-gray-700">
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-300 font-medium">
            {language === 'cpp' ? 'C++' : language.charAt(0).toUpperCase() + language.slice(1)}
          </span>
          <span className="text-gray-500">|</span>
          <span className="text-xs text-gray-400">Monaco Editor</span>
        </div>

        <div className="flex items-center space-x-3">
          {/* Font Size Controls */}
          <div className="flex items-center space-x-2">
            <button
              onClick={decreaseFontSize}
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Decrease font size"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </button>
            <span className="text-xs text-gray-400 w-8 text-center">{fontSize}px</span>
            <button
              onClick={increaseFontSize}
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Increase font size"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>

          {/* Status */}
          <div className="flex items-center space-x-2 text-xs text-gray-400">
            <svg className="w-3 h-3 text-green-500" fill="currentColor" viewBox="0 0 20 20">
              <circle cx="10" cy="10" r="5" />
            </svg>
            <span>Ready</span>
          </div>
        </div>
      </div>

      {/* Monaco Editor */}
      <Editor
        height={height}
        language={languageMap[language]}
        value={value}
        onChange={handleEditorChange}
        theme={theme}
        options={{
          minimap: { enabled: false },
          fontSize: fontSize,
          fontFamily: "'Fira Code', 'Consolas', 'Monaco', monospace",
          fontLigatures: true,
          lineNumbers: 'on',
          roundedSelection: true,
          scrollBeyondLastLine: false,
          readOnly: readOnly,
          automaticLayout: true,
          tabSize: 4,
          insertSpaces: true,
          wordWrap: 'on',
          wrappingIndent: 'same',
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          smoothScrolling: true,
          suggest: {
            showMethods: true,
            showFunctions: true,
            showConstructors: true,
            showFields: true,
            showVariables: true,
            showClasses: true,
            showStructs: true,
            showInterfaces: true,
            showModules: true,
            showProperties: true,
            showEvents: true,
            showOperators: true,
            showUnits: true,
            showValues: true,
            showConstants: true,
            showEnums: true,
            showEnumMembers: true,
            showKeywords: true,
            showWords: true,
            showColors: true,
            showFiles: true,
            showReferences: true,
            showFolders: true,
            showTypeParameters: true,
            showSnippets: true
          },
          quickSuggestions: {
            other: true,
            comments: false,
            strings: false
          },
          acceptSuggestionOnCommitCharacter: true,
          acceptSuggestionOnEnter: 'on',
          accessibilitySupport: 'auto',
          autoIndent: 'full',
          codeLens: true,
          colorDecorators: true,
          contextmenu: true,
          dragAndDrop: true,
          folding: true,
          foldingHighlight: true,
          formatOnPaste: true,
          formatOnType: true,
          hideCursorInOverviewRuler: false,
          highlightActiveIndentGuide: true,
          links: true,
          mouseWheelZoom: true,
          multiCursorModifier: 'alt',
          overviewRulerBorder: true,
          overviewRulerLanes: 3,
          padding: { top: 10, bottom: 10 },
          parameterHints: { enabled: true },
          renderControlCharacters: false,
          renderFinalNewline: 'on',
          renderLineHighlight: 'all',
          renderWhitespace: 'selection',
          rulers: [],
          scrollbar: {
            vertical: 'visible',
            horizontal: 'visible',
            verticalScrollbarSize: 10,
            horizontalScrollbarSize: 10
          },
          selectOnLineNumbers: true,
          showFoldingControls: 'always',
          snippetSuggestions: 'top',
          bracketPairColorization: {
            enabled: true
          }
        }}
        loading={
          <div className="flex items-center justify-center h-full bg-[#1e1e1e]">
            <div className="text-white">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-2 text-sm text-gray-400">Loading Editor...</p>
            </div>
          </div>
        }
      />
    </div>
  );
}
