import ts from 'typescript';
import { ATTRIBUTE, DIRECTIVE, ELEMENT, readVueFile } from './vueFile.ts';

/** A constant that holds class names has a name that ends with one of these words. */
export const CLASS_CONSTANT = /Class(?:Name|es)?$/;

/** A file of a demo folder. The name is the name of the file in the folder. */
export interface DemoFile {
  name: string;
  text: string;
}

/** The text with one space between its words and none at its ends. */
export function collapseSpace(text: string): string {
  return text.trim().split(/\s+/).join(' ');
}

function addNames(names: Set<string>, text: string): void {
  for (const name of text.split(/\s+/)) {
    if (name !== '') {
      names.add(name);
    }
  }
}

/** Adds the class names of each string of an expression, at any depth. */
function addExpression(names: Set<string>, node: ts.Node): void {
  if (ts.isStringLiteral(node) || ts.isTemplateLiteralToken(node)) {
    addNames(names, node.text);
  }
  ts.forEachChild(node, (child) => {
    addExpression(names, child);
  });
}

function isClassKey(name: ts.PropertyName): boolean {
  return (ts.isIdentifier(name) || ts.isStringLiteral(name)) && name.text === 'class';
}

/** Adds the class names of the class constants and of the `class` keys of the objects of a script. */
function addScript(names: Set<string>, text: string): void {
  const visit = (node: ts.Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      CLASS_CONSTANT.test(node.name.text) &&
      node.initializer
    ) {
      addExpression(names, node.initializer);
    } else if (ts.isPropertyAssignment(node) && isClassKey(node.name)) {
      addExpression(names, node.initializer);
    } else {
      ts.forEachChild(node, visit);
    }
  };
  visit(ts.createSourceFile('demo.ts', text, ts.ScriptTarget.Latest));
}

/**
 * The class names of a `.vue` or `.ts` file of a Vue demo: those of its class constants, of each
 * `class` key of an object, and of each `class` attribute and `:class` binding of its template.
 */
export function classNamesOfVue({ name, text }: DemoFile): Set<string> {
  const names = new Set<string>();
  if (!name.endsWith('.vue')) {
    addScript(names, text);
    return names;
  }
  const { nodes, scripts } = readVueFile(text);
  for (const script of scripts) {
    addScript(names, script);
  }
  for (const node of nodes) {
    if (node.type !== ELEMENT) {
      continue;
    }
    for (const prop of node.props ?? []) {
      if (prop.type === ATTRIBUTE && prop.name === 'class' && prop.value !== undefined) {
        addNames(names, prop.value.content);
      } else if (
        prop.type === DIRECTIVE &&
        prop.name === 'bind' &&
        prop.arg?.content === 'class' &&
        prop.exp?.content !== undefined
      ) {
        // The parentheses make an object or an array at the start an expression.
        const expression = `(${prop.exp.content})`;
        addExpression(names, ts.createSourceFile('class.ts', expression, ts.ScriptTarget.Latest));
      }
    }
  }
  return names;
}
