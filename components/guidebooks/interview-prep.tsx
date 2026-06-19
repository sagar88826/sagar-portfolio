"use client"

import * as React from "react"
import Link from "next/link"
import {
  Moon,
  SunMedium,
  Search,
  ChevronDown,
  CheckCircle2,
  Circle,
  X,
  BookOpen,
} from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

/* ─── Types ──────────────────────────────────────────────────────────────── */
type QA = { q: string; a: string }
type SubSection = { id: string; label: string; icon: string; questions: QA[] }
type Track = {
  id: string
  label: string
  icon: string
  color: string
  accent: string
  dimAccent: string
  sections: SubSection[]
}

/* ─── Data ───────────────────────────────────────────────────────────────── */
const TRACKS: Track[] = [
  /* ═══════════════════════════════════════════════════════════════════════════
     TRACK 1 — JAVASCRIPT
  ═══════════════════════════════════════════════════════════════════════════ */
  {
    id: "js",
    label: "JavaScript",
    icon: "📜",
    color: "var(--amber)",
    accent: "[--trackAccent:var(--amber)]",
    dimAccent: "[--trackDim:var(--amberDim)]",
    sections: [
      {
        id: "js-fundamentals",
        label: "Core Language Fundamentals",
        icon: "⚡",
        questions: [
          {
            q: "Explain the event loop. What is the call stack vs. the task queue?",
            a: "Call stack: Synchronous code executes here. LIFO (last in, first out). Function calls push frames; returns pop them.\n\nTask queue (macrotask): setTimeout, setInterval, I/O callbacks wait here.\n\nMicrotask queue: Promise.then(), queueMicrotask(), MutationObserver callbacks. Runs BEFORE the next macrotask.\n\nEvent loop order:\n1. Run current synchronous code (drain call stack)\n2. Drain microtask queue (ALL microtasks)\n3. Render (browser only)\n4. Pick next macrotask\n5. Repeat",
          },
          {
            q: "What is a closure? Give a practical example.",
            a: "A closure is a function that remembers its lexical scope even when executed outside that scope.\n\nPractical example — counter:\nfunction makeCounter() {\n  let count = 0;\n  return () => ++count; // closes over 'count'\n}\nconst counter = makeCounter();\ncounter(); // 1\ncounter(); // 2 — 'count' persists between calls\n\nUsed in: event handlers, module patterns, memoization, currying, debounce/throttle.",
          },
          {
            q: "Explain prototypal inheritance vs. class-based inheritance.",
            a: "JavaScript uses prototypal inheritance — objects inherit directly from other objects via the prototype chain.\n\nclass syntax (ES6) is syntactic sugar over prototypal inheritance:\nclass Animal { speak() {} }\nclass Dog extends Animal { bark() {} }\n// Dog.prototype.__proto__ === Animal.prototype\n\nKey difference: In classical OOP, classes define blueprints. In JS, objects inherit from other objects. The class keyword makes it look like classical OOP but the prototype chain is still there.",
          },
          {
            q: "What is the difference between var, let, and const?",
            a: "• var: Function-scoped, hoisted (initialized to undefined), re-declarable, re-assignable.\n• let: Block-scoped, in the temporal dead zone (not accessible before declaration), not re-declarable, re-assignable.\n• const: Block-scoped, in TDZ, not re-declarable, NOT re-assignable (but objects/arrays are mutable).\n\nBest practice: Use const by default. Use let when you need to reassign. Never use var.",
          },
          {
            q: "Explain this binding rules in JavaScript.",
            a: "1. Default binding: In non-strict mode, this = window/global. In strict mode, this = undefined.\n2. Implicit binding: obj.method() — this = obj.\n3. Explicit binding: .call(ctx), .apply(ctx), .bind(ctx) — this = ctx.\n4. new binding: new Constructor() — this = newly created object.\n5. Arrow function: No own this. Captures this from enclosing lexical scope at definition time.\n\nPriority: new > explicit > implicit > default.",
          },
          {
            q: "What is the difference between == and ===?",
            a: "=== (strict equality): Compares value AND type. No type coercion.\n5 === '5' → false\n\n== (loose equality): Compares value only, with type coercion following complex rules:\n5 == '5' → true (string coerced to number)\nnull == undefined → true\nnull == 0 → false\n\nBest practice: Always use ===. The only exception: null == undefined is a useful shortcut to check for both at once.",
          },
          {
            q: "Explain Promise chains vs. async/await.",
            a: "Promise chains:\nfetch(url)\n  .then(res => res.json())\n  .then(data => process(data))\n  .catch(err => handle(err));\n\nasync/await (syntactic sugar over Promises):\nasync function load() {\n  try {\n    const res = await fetch(url);\n    const data = await res.json();\n    return process(data);\n  } catch (err) { handle(err); }\n}\n\nasync/await is preferred: reads like synchronous code, consistent error handling, easier to debug.",
          },
          {
            q: "What is hoisting? How does it work for var, let, and functions?",
            a: "Hoisting is JavaScript's behaviour of moving declarations to the top of their scope before execution.\n\n• var: Hoisted AND initialized to undefined. You can read it before the declaration (gets undefined).\n• let/const: Hoisted but NOT initialized (temporal dead zone). Accessing before declaration throws ReferenceError.\n• function declarations: Fully hoisted — both name AND body. You can call them before they appear.\n• function expressions (const fn = () => {}): Only the variable is hoisted (as undefined if var).",
          },
          {
            q: "Explain the difference between null and undefined.",
            a: "undefined: A variable has been declared but not assigned a value. Also the default return value of functions.\n\nnull: An intentional absence of value. You explicitly set something to null.\n\ntypeof undefined → 'undefined'\ntypeof null → 'object' (historic JS bug)\n\nnull == undefined → true (loose equality)\nnull === undefined → false (strict equality)\n\nBest practice: Use undefined for unset variables, null for intentionally empty values.",
          },
          {
            q: "What is the Temporal Dead Zone (TDZ)?",
            a: "The TDZ is the period between entering a block scope and the let/const declaration being initialized.\n\nconsole.log(x); // ReferenceError: Cannot access 'x' before initialization\nlet x = 5;\n\nThe variable x exists in the scope (it was hoisted) but accessing it before line 2 throws a ReferenceError. This is the TDZ.\n\nWhy it matters: It prevents the confusing 'undefined' you'd get with var in the same scenario, catching bugs at the right point.",
          },
          {
            q: "What are the possible ways to create objects in JavaScript?",
            a: "There are several ways to create objects in JavaScript:\n\n1. Object Literal (Most common):\n   const obj = { name: 'Sagar' };\n\n2. Constructor Function:\n   function Person(name) { this.name = name; }\n   const obj = new Person('Sagar');\n\n3. Object.create():\n   const proto = { greet() { return 'Hi'; } };\n   const obj = Object.create(proto);\n\n4. ES6 Classes:\n   class Person { constructor(name) { this.name = name; } }\n   const obj = new Person('Sagar');\n\n5. Object Constructor (Not recommended):\n   const obj = new Object();\n\n6. Singleton / Factory patterns.",
          },
          {
            q: "What is a prototype chain and how does it work?",
            a: "Every JavaScript object has a private property (referred to as [[Prototype]]) that points to another object (its prototype).\n\nWhen you access a property on an object:\n1. It looks for the property on the object itself.\n2. If not found, it looks at the object's prototype (__proto__).\n3. It climbs the chain until it finds the property or reaches null (Object.prototype.__proto__ === null).\n\nExample:\nconst animal = { eats: true };\nconst rabbit = { jumps: true, __proto__: animal };\nconsole.log(rabbit.eats); // true (inherited)",
          },
          {
            q: "What is the difference between call, apply, and bind?",
            a: "All three are used to set the 'this' context of a function explicitly:\n\n• call: Invokes the function immediately. Arguments are passed individually.\n  func.call(context, arg1, arg2);\n\n• apply: Invokes the function immediately. Arguments are passed as an array.\n  func.apply(context, [arg1, arg2]);\n\n• bind: Returns a new function with the 'this' context pre-bound. Does not execute immediately.\n  const boundFunc = func.bind(context, arg1);\n  boundFunc(arg2);",
          },
          {
            q: "What is JSON and what are its common operations?",
            a: "JSON (JavaScript Object Notation) is a lightweight text-based format for data interchange.\n\nCommon operations:\n\n1. JSON.stringify(object, replacer, space):\n   Converts a JavaScript object/value to a JSON string. Removes methods, symbols, and undefined values.\n   const jsonStr = JSON.stringify({ name: 'Sagar', age: 25 });\n\n2. JSON.parse(text, reviver):\n   Parses a JSON string, constructing the JavaScript value/object described by the string.\n   const obj = JSON.parse(jsonStr);",
          },
          {
            q: "What is the difference between the slice and splice array methods?",
            a: "• slice(start, end):\n  - Returns a shallow copy of a portion of an array.\n  - Does NOT modify the original array (pure function).\n  - Syntax: arr.slice(1, 3)\n\n• splice(start, deleteCount, item1, item2...):\n  - Adds, removes, or replaces elements in-place.\n  - MODIFIES the original array (mutator function).\n  - Returns the deleted elements.\n  - Syntax: arr.splice(1, 2, 'newElement')",
          },
          {
            q: "How do you compare an Object and a Map?",
            a: "• Key Types: Objects only allow Strings and Symbols as keys. Maps allow keys of ANY type (objects, functions, primitives).\n• Iteration: Map is directly iterable (for...of). Object requires getting keys first (Object.keys) or for...in.\n• Size: Map has a 'size' property. Object size must be calculated manually.\n• Performance: Map is optimized for frequent additions and removals of key-value pairs.\n• Ordering: Map preserves insertion order of keys. Object keys are ordered following specific, complex rules.",
          },
          {
            q: "What are arrow functions (lambda expressions) and how do they differ from regular functions?",
            a: "Arrow functions (introduced in ES6) provide a shorter syntax for writing function expressions.\n\nDifferences from regular functions:\n1. Lexical 'this': Arrow functions don't have their own 'this'. They inherit 'this' from the enclosing scope.\n2. No arguments object: They don't have the 'arguments' binding (use rest parameters instead).\n3. Cannot be used as constructors: Calling them with 'new' throws an error.\n4. No prototype property: They do not have a prototype.\n5. Syntax: implicit return for single expressions: () => 'hello'.",
          },
          {
            q: "What is the difference between a first-class function and a higher-order function?",
            a: "• First-Class Function: A programming language feature where functions are treated like any other variable. They can be assigned to variables, passed as arguments, or returned from other functions.\n  const greet = () => 'Hello';\n\n• Higher-Order Function: A function that takes one or more functions as arguments, or returns a function as its result.\n  const runTwice = (fn) => { fn(); fn(); };\n  Examples: map(), filter(), reduce().",
          },
          {
            q: "What are pure functions, side effects, and their benefits?",
            a: "• Pure Function: A function that always returns the same output for the same input, and has no side effects.\n\n• Side Effects: Any state change outside the function's local scope (e.g., modifying a global variable, printing to console, making an API request, writing to disk, mutating input arguments).\n\n• Benefits of Pure Functions:\n  - Predictable and easy to test\n  - Cacheable (memoization)\n  - Referentially transparent (can be replaced by their output value)\n  - Thread-safe / easier to run in parallel",
          },
          {
            q: "What is function currying? Explain with an example.",
            a: "Currying is a technique of translating a function that takes multiple arguments into a sequence of functions, each taking a single argument.\n\nExample:\n// Regular function\nconst add = (a, b) => a + b;\n\n// Curried function\nconst curriedAdd = (a) => (b) => a + b;\n\nconst addFive = curriedAdd(5);\nconsole.log(addFive(3)); // 8\n\nWhy use it: Helps in creating specialized utility functions (partial application), reusability, and functional composition.",
          },
          {
            q: "What is an IIFE (Immediately Invoked Function Expression) and its use cases?",
            a: "An IIFE is a function that runs as soon as it is defined:\n(function() {\n  // private code\n})();\n\nOr using arrow function:\n(() => {\n  // private code\n})();\n\nWhy use it:\n1. Avoid polluting the global namespace: Variables declared inside IIFE are not visible outside.\n2. Create module scopes (pre-ES6 modules era).\n3. Execute initialization code that only runs once.",
          },
          {
            q: "What is memoization and how does it work?",
            a: "Memoization is an optimization technique used to speed up computer programs by storing the results of expensive function calls and returning the cached result when the same inputs occur again.\n\nIt works by:\n1. Intercepting function calls.\n2. Checking a cache (typically an Object or Map) using the arguments as keys.\n3. If key exists, return the cached result.\n4. If not, compute, store in cache, and return.\n\nGreat for recursive calculations like Fibonacci or heavy data parsing.",
          },
          {
            q: "What is scope in JavaScript? Explain global, local, block, and lexical scope.",
            a: "Scope determines the accessibility (visibility) of variables in your code.\n\n• Global Scope: Variables declared outside any function or block are accessible anywhere.\n• Local/Function Scope: Variables declared within a function are only accessible inside that function.\n• Block Scope (ES6): Variables declared with let/const inside a block {} are only accessible inside that block.\n• Lexical Scope: Inner functions have access to variables declared in their outer parent scopes. Determined at compile time based on nesting.",
          },
          {
            q: "What are JavaScript modules (CommonJS vs ES Modules)?",
            a: "Modules allow you to break code into separate reusable files:\n\n• CommonJS (CJS):\n  - Syntax: require() and module.exports\n  - Synchronous loading. Node.js default (historic).\n  - Evaluates at runtime.\n\n• ES Modules (ESM):\n  - Syntax: import and export\n  - Asynchronous loading. Standard for modern JS.\n  - Statically analyzed (allows tree-shaking/dead-code elimination).\n  - Supports top-level await.",
          },
          {
            q: "What is a callback function and why do we need callbacks?",
            a: "A callback function is a function passed as an argument to another function, to be executed after some event or task is completed.\n\nWhy we need them: JavaScript is single-threaded and asynchronous. Callbacks allow us to perform tasks like fetching data, reading files, or handling user interactions without blocking the execution of the main thread. When the async operation is finished, the callback is executed with the result.",
          },
          {
            q: "What is callback hell and how can it be avoided?",
            a: "Callback hell is a pattern of nested callbacks that makes code hard to read, maintain, and debug. It resembles a pyramid structure (the 'Pyramid of Doom').\n\nExample:\ngetData(val => {\n  getMoreData(val, val2 => {\n    saveData(val2, () => {\n      console.log('Done!');\n    });\n  });\n});\n\nHow to avoid it:\n1. Modularize: Split code into independent shallow functions.\n2. Promises: Chain operations using .then().\n3. Async/await: Use try/catch and await for synchronous-looking structure (cleanest solution).",
          },
          {
            q: "What is a Promise and what are its three states?",
            a: "A Promise is an object representing the eventual completion or failure of an asynchronous operation.\n\nThree states:\n1. Pending: Initial state, neither fulfilled nor rejected.\n2. Fulfilled: The operation completed successfully (resolves to a value).\n3. Rejected: The operation failed (rejects with an error or reason).\n\nPromises are immutable once they transition from Pending to either Fulfilled or Rejected.",
          },
          {
            q: "Explain the differences between Promise.all, Promise.race, Promise.allSettled, and Promise.any.",
            a: "• Promise.all(iterable):\n  - Resolves when ALL promises resolve. Rejects immediately if ANY promise rejects (fail-fast).\n\n• Promise.race(iterable):\n  - Resolves or rejects as soon as the FIRST promise settles (resolves or rejects).\n\n• Promise.allSettled(iterable) (ES2020):\n  - Resolves when ALL promises settle (each either resolves or rejects). Never rejects. Returns an array of statuses.\n\n• Promise.any(iterable) (ES2021):\n  - Resolves as soon as the FIRST promise resolves. Rejects only if ALL promises reject.",
          },
          {
            q: "What is strict mode in JavaScript and why do we need it?",
            a: "Strict Mode ('use strict') is a way to opt into a restricted variant of JavaScript.\n\nWhy we need it:\n1. Eliminates quiet errors by throwing exceptions (e.g., assigning to undeclared variables throws ReferenceError instead of creating global variables).\n2. Fixes mistakes that make it difficult for JS engines to perform optimizations (sometimes runs faster).\n3. Prevents using reserved words as variable names.\n4. Disallows duplicate parameter names in functions.\n5. Sets 'this' to undefined in global functions (prevents accidental window pollution).",
          },
          {
            q: "What is the purpose of the double exclamation operator (!!)?",
            a: "The double exclamation (!!) operator is a shortcut to convert any value into its corresponding boolean representation (truthy or falsy).\n\nHow it works:\n• The first ! negates the value and converts it to a boolean.\n• The second ! negates that boolean, restoring the original truthy/falsy state as a pure boolean.\n\nExample:\n!!'hello' // true\n!!0       // false\n!!null    // false\n!!{}      // true",
          },
          {
            q: "What is the purpose of the delete operator? What can it delete?",
            a: "The delete operator removes a property from an object. If no references to the property remain, it is eventually freed automatically.\n\n• Can delete: Object properties (e.g., delete user.age).\n• Cannot delete: Variables declared with var, let, or const, and predefined built-in properties/methods.\n\nReturns: true if deletion succeeded, or if the property doesn't exist. Returns false in strict mode if attempting to delete a non-configurable property.",
          },
          {
            q: "Explain the typeof operator. What does it return for different types?",
            a: "The typeof operator returns a string indicating the type of the unevaluated operand.\n\nReturns:\n• 'undefined' for undefined\n• 'boolean' for booleans\n• 'number' for numbers (and NaN)\n• 'string' for strings\n• 'bigint' for BigInt values\n• 'symbol' for Symbol values\n• 'function' for functions (which are objects internally)\n• 'object' for objects, arrays, and null (historical bug)",
          },
          {
            q: "What is the difference between isNaN and Number.isNaN?",
            a: "• isNaN(value):\n  - Coerces the value to a number before checking.\n  - Returns true if the coerced value is NaN.\n  - isNaN('hello') → true (coerced to NaN)\n\n• Number.isNaN(value) (ES6):\n  - Checks if the value is strictly NaN without type coercion.\n  - Returns true ONLY if type is number and value is NaN.\n  - Number.isNaN('hello') → false (type is string, not coerced)\n  - Number.isNaN(NaN) → true",
          },
          {
            q: "What is an event flow? Explain event bubbling, event capturing, and target phase.",
            a: "Event flow is the order in which events are received on the page.\n\nPhases:\n1. Capturing Phase (Trickling):\n   The event travels from the Window down through the DOM tree to the target element.\n\n2. Target Phase:\n   The event is triggered on the target element.\n\n3. Bubbling Phase:\n   The event travels back up the DOM tree from the target element to the Window (default behavior for addEventListener).",
          },
          {
            q: "What is event delegation and when should you use it?",
            a: "Event delegation is a design pattern where you attach a single event listener to a parent element rather than attaching listeners to multiple individual child elements.\n\nHow it works: It leverages event bubbling. When an event triggers on a child, it bubbles up to the parent, where the parent listener handles it (checking event.target to identify which child was clicked).\n\nWhen to use: Dynamic elements (children added/removed), large lists (improves performance by reducing memory usage).",
          },
          {
            q: "What is the difference between preventDefault() and stopPropagation()?",
            a: "• preventDefault():\n  - Cancels the browser's default action associated with the event (e.g., stops a form submit from reloading page, stops an anchor click from navigating).\n  - Does NOT stop the event from bubbling up the DOM.\n\n• stopPropagation():\n  - Stops the event from propagating (bubbling/capturing) further up or down the DOM tree.\n  - Does NOT prevent the browser's default action.",
          },
          {
            q: "What is the difference between document load and DOMContentLoaded events?",
            a: "• DOMContentLoaded:\n  - Fired when the initial HTML document has been completely parsed, without waiting for stylesheets, images, and subframes to finish loading.\n  - Best for: Code that binds DOM events or manipulates DOM structure.\n\n• window.onload (load event):\n  - Fired when the entire page has loaded, including all dependent resources (stylesheets, images, scripts).\n  - Best for: Calculating layout positions or image-dependent analytics.",
          },
          {
            q: "What are rest parameters and the spread operator? Compare them.",
            a: "Both use the triple-dot syntax (...) but serve opposite purposes:\n\n• Rest Parameters: Gathers individual arguments into an array.\n  Used in function signatures.\n  const sum = (...args) => args.reduce((a, b) => a + b);\n\n• Spread Operator: Expands an array or object into individual elements.\n  Used in function calls, array/object literals.\n  const combined = [...arr1, ...arr2];\n  const copiedObj = { ...originalObj };",
          },
          {
            q: "What is destructuring assignment and how does it work?",
            a: "Destructuring is a special syntax that allows unpacking values from arrays, or properties from objects, into distinct variables.\n\nExamples:\n// Array Destructuring (order-based)\nconst [first, second] = [10, 20];\n\n// Object Destructuring (key-based)\nconst { name, age } = { name: 'Sagar', age: 25 };\n\nFeatures:\n• Supports default values: const [x = 1] = [];\n• Supports renaming: const { name: userName } = user;\n• Nested destructuring: const { address: { city } } = user;",
          },
          {
            q: "What is the difference between Object.freeze() and Object.seal()?",
            a: "• Object.freeze(obj):\n  - Makes an object completely immutable.\n  - Prevents adding new properties, removing existing properties, or changing property values/descriptors.\n  - Object.isFrozen(obj) → true\n\n• Object.seal(obj):\n  - Prevents adding new properties or removing existing properties.\n  - Allows modifying the values of EXISTING properties.\n  - Object.isSealed(obj) → true",
          },
          {
            q: "What is a WeakMap and how does it differ from a Map?",
            a: "• Keys must be objects: WeakMap keys must be objects or non-registered symbols (no primitives). Map keys can be anything.\n• Weak references: Keys in WeakMap are held weakly. If there are no other references to a key object, it can be garbage collected.\n• Non-iterable: WeakMap cannot be iterated (no keys(), values(), entries(), clear() or size).\n\nUse cases: Caching metadata without causing memory leaks, storing private data for object instances.",
          },
          {
            q: "What is a WeakSet and how does it differ from a Set?",
            a: "• Values must be objects: WeakSet can only store objects (no primitives). Set can store any value.\n• Weak references: Objects in WeakSet are held weakly. If an object is not referenced elsewhere, it will be garbage collected.\n• Non-iterable: WeakSet is not iterable, has no size, and doesn't support clear().\n\nUse cases: Tagging objects with state metadata, tracking active connections or DOM elements without preventing garbage collection.",
          },
          {
            q: "What are JavaScript accessors (Getters and Setters)?",
            a: "Accessors are functions that execute on getting or setting a property value, styled syntactically as standard properties.\n\nExample:\nconst person = {\n  first: 'Sagar',\n  last: 'Mandal',\n  get fullName() { return this.first + ' ' + this.last; },\n  set fullName(val) {\n    const parts = val.split(' ');\n    this.first = parts[0];\n    this.last = parts[1];\n  }\n};\n\nBenefits: Encapsulation, validation on update, lazily calculated properties.",
          },
          {
            q: "What are primitive vs. non-primitive (reference) data types in JavaScript?",
            a: "• Primitive Types: Stored directly on the stack by value. Immutable.\n  Types (7): string, number, boolean, null, undefined, symbol, bigint.\n  let a = 10; let b = a; // independent copy\n\n• Non-Primitive (Reference) Types: Stored on the heap; reference is stored on the stack. Mutable.\n  Types: Object (includes Array, Function, Date, Map, Set, etc.).\n  let obj1 = { val: 1 }; let obj2 = obj1; // sharing the same reference",
          },
          {
            q: "What is the difference between a shallow copy and a deep copy of an object?",
            a: "• Shallow Copy:\n  - Copies only the top-level properties. Nested objects/arrays are copied by reference (shared).\n  - Created using: { ...obj }, Object.assign({}, obj), or arr.slice().\n\n• Deep Copy:\n  - Recursively copies all levels of the object, creating completely independent nested copies.\n  - Created using: structuredClone(obj), JSON.parse(JSON.stringify(obj)) (has limitations), or custom recursive clone functions.",
          },
          {
            q: "What is the nullish coalescing operator (??) vs. logical OR (||)?",
            a: "• Logical OR (||):\n  - Returns the right-hand operand if the left-hand operand is ANY falsy value (0, '', false, null, undefined, NaN).\n  - const size = 0 || 10; // size is 10 (incorrect if 0 is a valid value)\n\n• Nullish Coalescing (??):\n  - Returns the right-hand operand ONLY if the left-hand operand is null or undefined.\n  - const size = 0 ?? 10; // size is 0 (correct behavior for numerical parameters)",
          },
          {
            q: "What is optional chaining (?.) and how does it prevent errors?",
            a: "Optional Chaining (?.) allows reading the value of a property located deep within a chain of connected objects without having to validate that each reference in the chain is valid.\n\nIf the reference before ?. is null or undefined, the expression short-circuits and evaluates to undefined (rather than throwing a TypeError).\n\nExample:\nconst city = user?.address?.city;\n// Equivalent to:\n// const city = (user && user.address) ? user.address.city : undefined;",
          },
          {
            q: "What is pass by value vs. pass by reference in JavaScript?",
            a: "• Pass by Value (Primitives): When passing a primitive to a function, a copy of the value is passed. Changes inside the function do not affect the original variable.\n\n• Pass by Reference (Objects): When passing an object, the reference (memory address) is passed. Modifying properties of the object inside the function modifies the original object.\n\nNote: In JS, variable reassignment inside the function (obj = {}) breaks the reference and does not affect the original variable (this is called call-by-sharing).",
          },
          {
            q: "What is structuredClone and when should you use it?",
            a: "structuredClone() is a built-in global function (ES2022 / modern browsers and Node 17+) for deep-copying values.\n\nWhy it's better than JSON.parse(JSON.stringify(obj)):\n• Handles circular references.\n• Handles built-in types: Date, RegExp, Map, Set, ArrayBuffer, Blob, etc.\n• Correctly transfers transferable objects (like ArrayBuffer).\n\nLimitations: Cannot clone functions, DOM nodes, or descriptors/getters/setters (throws DataCloneError).",
          },
          {
            q: "What is the difference between for...in and for...of loops?",
            a: "• for...in:\n  - Iterates over all enumerable keys (property names) of an object (including inherited prototype keys).\n  - Best for: Inspecting object properties.\n\n• for...of (ES6):\n  - Iterates over the values of an iterable object (Arrays, Strings, Maps, Sets, NodeLists).\n  - Ignores custom non-index properties.\n  - Best for: Looping through array elements.",
          },
          {
            q: "What are generator functions and how do they work?",
            a: "Generator functions can yield execution control and resume at a later point, returning values lazily.\n\nDeclared with function* syntax and utilize the yield keyword:\n\nfunction* countUp() {\n  yield 1;\n  yield 2;\n}\nconst generator = countUp(); // returns iterator\ngenerator.next(); // { value: 1, done: false }\ngenerator.next(); // { value: 2, done: false }\ngenerator.next(); // { value: undefined, done: true }\n\nUsed for: Custom iterators, async flow control, processing infinite sequences.",
          },
        ],
      },
      {
        id: "js-tricks",
        label: "Exact Output & Trick Questions",
        icon: "🎭",
        questions: [
          {
            q: "What does typeof null return and why is it a bug?",
            a: "typeof null === 'object' // true — this is a historic bug in JavaScript.\n\nWhy: In early JS implementations, values were stored with a type tag. The null value (0x00) had the same type tag as objects (000). The bug was never fixed for backward compatibility.\n\nCorrect null check: value === null (not typeof value === 'object').",
          },
          {
            q: "What is the output of [1,2,3].map(parseInt)?",
            a: "[1, NaN, NaN]\n\nWhy: Array.map passes (value, index, array) to the callback. parseInt takes (string, radix). So:\n• parseInt('1', 0) → 1 (radix 0 treated as 10)\n• parseInt('2', 1) → NaN (radix 1 is invalid)\n• parseInt('3', 2) → NaN ('3' is not valid in base-2)\n\nFix: [1,2,3].map(n => parseInt(n)) or [1,2,3].map(Number)",
          },
          {
            q: "What does [] + [] return? What about [] + {}?",
            a: "[] + [] → '' (empty string)\nWhy: [] converts to ''. '' + '' = ''\n\n[] + {} → '[object Object]'\nWhy: [] converts to ''. {} converts to '[object Object]'.\n\n{} + [] → 0 (if {} is parsed as a block, not an object literal)\nWhy: {} as a statement = empty block. +[] = +''; = 0. Context matters!",
          },
          {
            q: "What is the output of 0.1 + 0.2 === 0.3?",
            a: "false\n\nWhy: Floating-point arithmetic in IEEE 754 cannot represent 0.1 or 0.2 exactly in binary. The result of 0.1 + 0.2 is 0.30000000000000004.\n\nFix: Math.abs(0.1 + 0.2 - 0.3) < Number.EPSILON → true\n\nOr: Use toFixed() for display, or work in integers (e.g., store cents instead of dollars).",
          },
          {
            q: "What is NaN and how do you check for it?",
            a: "NaN (Not a Number) is the result of invalid numeric operations:\nparseInt('hello') // NaN\n0 / 0            // NaN\n\nTrick: NaN === NaN → false! NaN is the only value not equal to itself.\n\nCorrect checks:\n• Number.isNaN(value) — strict check (doesn't coerce)\n• isNaN(value) — legacy, coerces strings first (isNaN('hello') → true)\n• Object.is(value, NaN) — returns true for NaN\n\nBest practice: Use Number.isNaN().",
          },
        ],
      },
      {
        id: "js-coding",
        label: "Coding Challenges & Polyfills",
        icon: "🧩",
        questions: [
          {
            q: "Implement a debounce function.",
            a: "function debounce(fn, delay) {\n  let timer;\n  return function(...args) {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn.apply(this, args), delay);\n  };\n}\n\n// Usage\nconst debouncedSearch = debounce(searchAPI, 300);\ninput.addEventListener('input', debouncedSearch);\n\nDebounce delays execution until the user stops firing the event. Useful for search inputs, resize handlers, save-on-type.",
          },
          {
            q: "Implement a throttle function.",
            a: "function throttle(fn, limit) {\n  let inThrottle = false;\n  return function(...args) {\n    if (!inThrottle) {\n      fn.apply(this, args);\n      inThrottle = true;\n      setTimeout(() => inThrottle = false, limit);\n    }\n  };\n}\n\nThrottle ensures a function executes at most once per interval. Useful for scroll handlers, mousemove, window resize.",
          },
          {
            q: "Implement Array.prototype.flat polyfill.",
            a: "Array.prototype.myFlat = function(depth = 1) {\n  if (depth === 0) return this.slice();\n  return this.reduce((acc, val) => {\n    if (Array.isArray(val)) {\n      return acc.concat(val.myFlat(depth - 1));\n    }\n    return [...acc, val];\n  }, []);\n};\n\n// Test\n[1, [2, [3, [4]]]].myFlat(2); // [1, 2, 3, [4]]",
          },
          {
            q: "Implement Promise.all from scratch.",
            a: "function promiseAll(promises) {\n  return new Promise((resolve, reject) => {\n    if (!promises.length) return resolve([]);\n    const results = [];\n    let remaining = promises.length;\n    promises.forEach((p, i) => {\n      Promise.resolve(p).then(val => {\n        results[i] = val;\n        if (--remaining === 0) resolve(results);\n      }).catch(reject);\n    });\n  });\n}\n\nKey: Use Promise.resolve(p) to handle non-Promise values. Use index to maintain order.",
          },
          {
            q: "Implement a deep clone function.",
            a: "function deepClone(obj) {\n  // Handle primitives, null, undefined\n  if (obj === null || typeof obj !== 'object') return obj;\n  \n  // Handle Date\n  if (obj instanceof Date) return new Date(obj);\n  \n  // Handle Array\n  if (Array.isArray(obj)) return obj.map(deepClone);\n  \n  // Handle Object\n  const clone = {};\n  for (const key in obj) {\n    if (Object.prototype.hasOwnProperty.call(obj, key)) {\n      clone[key] = deepClone(obj[key]);\n    }\n  }\n  return clone;\n}\n\nModern alternative: structuredClone(obj) — built-in in Node 17+ and modern browsers.",
          },
          {
            q: "Implement a memoize function.",
            a: "function memoize(fn) {\n  const cache = new Map();\n  return function(...args) {\n    const key = JSON.stringify(args);\n    if (cache.has(key)) return cache.get(key);\n    const result = fn.apply(this, args);\n    cache.set(key, result);\n    return result;\n  };\n}\n\n// Usage\nconst memoFib = memoize(function fib(n) {\n  if (n <= 1) return n;\n  return memoFib(n - 1) + memoFib(n - 2);\n});\n\nTrade-off: JSON.stringify key has edge cases with circular refs, functions, undefined.",
          },
        ],
      },
      {
        id: "js-dsa",
        label: "Data Structures & Algorithms",
        icon: "🌲",
        questions: [
          {
            q: "Explain Big-O notation with examples.",
            a: "Big-O describes how runtime/space grows as input size n grows:\n• O(1): Constant — array[0], hash map lookup\n• O(log n): Logarithmic — binary search\n• O(n): Linear — simple loop through array\n• O(n log n): Linearithmic — merge sort, heap sort\n• O(n²): Quadratic — nested loops (bubble sort)\n• O(2^n): Exponential — recursive Fibonacci without memoization\n• O(n!): Factorial — permutation generation\n\nInterview tip: Always state time AND space complexity.",
          },
          {
            q: "Implement binary search.",
            a: "function binarySearch(arr, target) {\n  let left = 0, right = arr.length - 1;\n  while (left <= right) {\n    const mid = Math.floor((left + right) / 2);\n    if (arr[mid] === target) return mid;\n    if (arr[mid] < target) left = mid + 1;\n    else right = mid - 1;\n  }\n  return -1;\n}\n\nTime: O(log n). Space: O(1). Requires sorted input.\nCommon mistake: (left + right) / 2 can overflow in fixed-integer languages. Use left + (right - left) / 2.",
          },
          {
            q: "Explain HashMap implementation and collision handling.",
            a: "A HashMap uses a hash function to map keys to array indices:\n1. hash(key) → index\n2. Store value at arr[index]\n3. Lookup: hash(key) → index → return arr[index]\n\nCollision handling:\n• Chaining: Each bucket holds a linked list.\n• Open addressing: If the bucket is taken, probe the next bucket.\n\nAverage O(1) for get/set/delete. Worst case O(n) with many collisions.",
          },
          {
            q: "DFS vs. BFS — when to use each?",
            a: "DFS: Goes deep first using a stack (or recursion). Explores as far as possible before backtracking.\n• Use for: Finding a path, detecting cycles, topological sort, maze solving.\n• Space: O(depth).\n\nBFS: Explores level by level using a queue.\n• Use for: Shortest path in unweighted graphs, finding nearest neighbours, level-order traversal.\n• Space: O(width).\n\nKey: BFS always finds the shortest path in an unweighted graph. DFS might not.",
          },
        ],
      },
      {
        id: "js-html-css",
        label: "HTML & CSS",
        icon: "🎨",
        questions: [
          {
            q: "What is the CSS box model? Explain box-sizing: border-box.",
            a: "The box model defines how element dimensions are calculated:\n• content-box (default): width/height = content only. Padding and border ADD to the total size.\n• border-box: width/height includes padding and border. Total size = the declared width.\n\nborder-box is almost universally preferred:\n* { box-sizing: border-box; } — prevents 'why is my 100%-wide element overflowing?' bugs.",
          },
          {
            q: "Explain CSS specificity and how the cascade works.",
            a: "Specificity is calculated as (a, b, c) where:\na = number of ID selectors (#id)\nb = class selectors (.class), attribute selectors ([attr]), pseudo-classes (:hover)\nc = type selectors (div, p) and pseudo-elements (::before)\n\n!important overrides all specificity. Inline styles beat all selectors. When specificity is equal, the last rule wins.\n\nCascade order: author styles > user styles > browser defaults.",
          },
          {
            q: "Difference between display: flex and display: grid?",
            a: "Flexbox: One-dimensional layout. Controls items along a single axis (row OR column). Best for components and navigation bars.\n\nGrid: Two-dimensional layout. Controls rows AND columns simultaneously. Best for page layouts and grid-based designs.\n\nRule of thumb: Use flex for components (one axis at a time), use grid for layouts (both axes). They can nest — a grid layout can contain flex containers.",
          },
          {
            q: "What is the difference between em, rem, px, and vw/vh?",
            a: "• px: Absolute pixels. Fixed regardless of user preferences.\n• em: Relative to the parent element's font-size. Compounds in nested elements.\n• rem: Relative to the root (html) font-size. Consistent across the document. Preferred for typography.\n• vw/vh: Viewport units. 1vw = 1% of viewport width. Useful for full-screen sections.\n\nBest practice: rem for font sizes, px for borders/shadows, vw/vh for responsive full-height sections.",
          },
          {
            q: "What are CSS custom properties (variables) and how do they differ from preprocessor variables?",
            a: "CSS custom properties (--var-name: value) are runtime variables scoped to the DOM:\n:root { --primary: #009981; }\n.btn { color: var(--primary); }\n\nDifferences from Sass/LESS variables:\n• Scoped to the element: Can be changed per-element or per-component.\n• Dynamic: Can be changed via JavaScript or media queries at runtime.\n• Inherited: Child elements inherit parent's custom properties.\n• Inspectable in DevTools\n\nSass variables are compile-time and produce static CSS values.",
          },
          {
            q: "Explain position: static, relative, absolute, fixed, sticky.",
            a: "• static (default): Normal document flow. top/left have no effect.\n• relative: Normal flow, but top/left OFFSET from its normal position. Creates a containing block for absolute children.\n• absolute: Removed from flow. Positioned relative to nearest positioned ancestor (or viewport). Used for overlays, dropdowns.\n• fixed: Removed from flow. Positioned relative to the VIEWPORT. Stays visible on scroll (nav bars, FABs).\n• sticky: Hybrid — normal flow until it hits a scroll threshold, then acts like fixed. Used for sticky headers.",
          },
        ],
      },
      {
        id: "js-storage",
        label: "Web Storage & Architecture",
        icon: "💾",
        questions: [
          {
            q: "Compare localStorage, sessionStorage, and cookies.",
            a: "localStorage: Persists indefinitely. ~5MB limit. Same-origin only. Not sent to server. Use for: user preferences, cached data.\n\nsessionStorage: Per browser tab. Cleared when tab closes. ~5MB limit. Same-origin only. Use for: tab-specific state.\n\ncookies: Sent to server with every request. Configurable expiry. ~4KB limit. Can be HttpOnly (JS can't read), Secure (HTTPS only), SameSite (CSRF protection). Use for: session tokens, auth.\n\nRule: Cookies for auth. localStorage for UI state. sessionStorage for temporary tab state.",
          },
          {
            q: "What is CORS and how does it work?",
            a: "CORS (Cross-Origin Resource Sharing) is a browser security mechanism that restricts HTTP requests made from a different origin (protocol + domain + port).\n\nHow it works:\n1. Browser sends a preflight OPTIONS request with Origin header.\n2. Server responds with Access-Control-Allow-Origin: * (or specific origin).\n3. If allowed, the browser sends the actual request.\n\nCommon fix: Add CORS headers on the server:\nAccess-Control-Allow-Origin: https://yourdomain.com\nAccess-Control-Allow-Methods: GET, POST\n\nNote: CORS is enforced by the browser, not the server. Server-to-server calls ignore it.",
          },
        ],
      },
    ],
  },

  /* ═══════════════════════════════════════════════════════════════════════════
     TRACK 2 — NODE.JS
  ═══════════════════════════════════════════════════════════════════════════ */
  {
    id: "node",
    label: "Node.js",
    icon: "🟩",
    color: "var(--green)",
    accent: "[--trackAccent:var(--green)]",
    dimAccent: "[--trackDim:var(--greenDim)]",
    sections: [
      {
        id: "node-core",
        label: "Core Concepts",
        icon: "🔁",
        questions: [
          {
            q: "Explain the Node.js event-driven, non-blocking I/O model.",
            a: "Node.js is single-threaded but handles concurrency via the event loop + libuv:\n1. Async I/O (file reads, network) is delegated to the OS or libuv's thread pool.\n2. When the OS completes the I/O, the callback is pushed to the event loop queue.\n3. The event loop picks up callbacks when the call stack is empty.\n\nThis means a single Node.js process can handle thousands of concurrent connections without thousands of threads. Optimal for I/O-bound workloads; poor for CPU-bound tasks (use Worker Threads or a separate process).",
          },
          {
            q: "What is the difference between process.nextTick() and setImmediate()?",
            a: "process.nextTick(): Runs BEFORE the next event loop iteration — after the current operation completes but before any I/O events. Highest priority.\n\nsetImmediate(): Runs AFTER I/O events in the current event loop iteration (in the check phase).\n\nOrder: current code → nextTick → microtasks (Promises) → I/O callbacks → setImmediate → setTimeout\n\nUse nextTick for: Deferring work until after the current function completes but before any I/O.\nUse setImmediate for: Yielding to I/O after the current I/O cycle.",
          },
          {
            q: "What is the Node.js cluster module? When would you use it?",
            a: "The cluster module creates child processes that share the same server port:\nif (cluster.isPrimary) {\n  for (let i = 0; i < os.cpus().length; i++) cluster.fork();\n} else {\n  app.listen(3000); // Each worker listens on the same port\n}\n\nUse when: You have CPU-bound workload and want to utilize all CPU cores. Node.js is single-threaded, so clustering creates multiple processes.\n\nModern alternative: Use a reverse proxy (nginx) + multiple Node instances, or use Worker Threads for CPU-intensive tasks within a single process.",
          },
          {
            q: "Explain streams in Node.js. What are the 4 types?",
            a: "Streams process data piece-by-piece without buffering the entire thing in memory.\n\n4 types:\n• Readable: Data source you can read from (fs.createReadStream, http.IncomingMessage)\n• Writable: Destination you can write to (fs.createWriteStream, http.ServerResponse)\n• Duplex: Both readable and writable (net.Socket)\n• Transform: Duplex that modifies data as it passes through (zlib.createGzip)\n\nWhy streams: Processing a 1GB file with fs.readFileSync loads it all into RAM. A Readable stream processes it in 64KB chunks.\n\nfs.createReadStream('large.csv').pipe(transform).pipe(res);",
          },
          {
            q: "What is the difference between CommonJS (require) and ES Modules (import)?",
            a: "CommonJS (require):\n• Synchronous loading\n• Runs at runtime\n• module.exports = {} / const x = require('./x')\n• Default in Node.js historically\n\nES Modules (import):\n• Asynchronous, static analysis possible\n• Parsed before execution (hoisted)\n• export default / import x from './x.js'\n• Must use file extensions in Node.js ('require doesn't need them)\n• Supports top-level await\n\nTo use ESM in Node.js: Set \"type\": \"module\" in package.json or use .mjs extension.",
          },
          {
            q: "How does Node.js handle errors? Patterns and best practices.",
            a: "Patterns:\n1. Callback error-first: cb(err, data) — legacy pattern, error is the first arg.\n2. Promises: reject(error) / try-catch with async/await\n3. Event emitter: emitter.on('error', handler) — MUST handle or process crashes.\n4. Uncaught exceptions: process.on('uncaughtException', handler) — use only for logging before graceful shutdown.\n\nBest practices:\n• Never ignore errors — at minimum, log them.\n• Use custom Error classes for structured errors.\n• Distinguish operational errors (invalid input) from programmer errors (bugs).\n• Always handle promise rejections (use process.on('unhandledRejection')).",
          },
        ],
      },
      {
        id: "node-databases",
        label: "Databases & Backend Patterns",
        icon: "🗄️",
        questions: [
          {
            q: "SQL vs. NoSQL — when to use each?",
            a: "SQL (PostgreSQL, MySQL): Use when you need ACID transactions, complex joins, structured schema, and strong consistency. Best for: financial data, user accounts, inventory.\n\nNoSQL (MongoDB, Redis, DynamoDB): Use when you need flexible schemas, horizontal scaling, high write throughput, or document/graph data models. Best for: logs, product catalogs, social feeds, real-time data.\n\nHybrid: SQL as primary store + Redis for caching/sessions + a document store for flexible event data.",
          },
          {
            q: "What is an index in a database? When would you add one?",
            a: "An index is a data structure (usually B-tree or hash) that speeds up data retrieval at the cost of extra storage and slower writes.\n\nWhen to add:\n• Columns in WHERE clauses\n• Columns in JOIN conditions\n• Columns in ORDER BY\n• Columns with high cardinality\n\nWhen NOT to add:\n• Tables with very few rows (full scan is faster)\n• Columns that change frequently (index maintenance overhead)\n• Low-cardinality columns (e.g., boolean — index rarely helps)",
          },
          {
            q: "Explain database transactions and ACID properties.",
            a: "A transaction is a sequence of operations executed as a single unit.\n\nACID:\n• Atomicity: All operations succeed or all fail. No partial completion.\n• Consistency: The database moves from one valid state to another. Constraints enforced.\n• Isolation: Concurrent transactions don't interfere. Results as if executed serially.\n• Durability: Committed transactions survive system failures.\n\nIsolation levels (weakest to strongest):\nRead Uncommitted → Read Committed → Repeatable Read → Serializable\n\nHigher isolation = fewer anomalies but more contention/slower throughput.",
          },
          {
            q: "What is connection pooling and why does it matter?",
            a: "Connection pooling maintains a pool of reusable database connections instead of opening/closing one per request.\n\nWhy it matters:\n• Opening a TCP connection + authentication takes 5–50ms.\n• A high-traffic app making 100 req/s would open/close 100 DB connections per second — overwhelming the DB.\n• Pool: Keep 10 connections open. Requests borrow a connection, use it, return it.\n\npg.Pool({ max: 10, idleTimeoutMillis: 30000 })\n\nTune pool size: ≈ (CPU cores * 2) + effective_spindle_count for PostgreSQL.",
          },
          {
            q: "Explain REST vs. GraphQL — trade-offs.",
            a: "REST:\n• Multiple endpoints (/users, /posts, /comments)\n• Over-fetching: GET /user returns all fields even if you only need name\n• Under-fetching: Requires multiple requests to build a complex view\n• HTTP caching works naturally (GET /users/1 is cacheable)\n• Simpler tooling, widely understood\n\nGraphQL:\n• Single endpoint, client specifies exact fields needed\n• No over/under-fetching\n• Strongly typed schema\n• Harder to cache (POST requests, query complexity varies)\n• Great for complex data graphs with many relationships\n\nUse REST for: Simple CRUD APIs, public APIs, teams new to GraphQL.\nUse GraphQL for: Complex data requirements, mobile clients (bandwidth-sensitive), rapid UI iteration.",
          },
        ],
      },
      {
        id: "node-architecture",
        label: "Architecture & Scalability",
        icon: "🏗️",
        questions: [
          {
            q: "Why would you choose Redis over Memcached?",
            a: "Redis advantages:\n• Rich data structures: Strings, Lists, Sets, Sorted Sets, Hashes, Streams\n• Persistence: RDB snapshots + AOF log (survives restarts)\n• Pub/Sub messaging built-in\n• Transactions: MULTI/EXEC\n• Lua scripting\n• Primary-replica replication\n\nChoose Memcached when:\n• Pure simple key-value caching with maximum throughput\n• Multi-threaded performance is critical\n• You don't need persistence, data structures, or pub/sub\n\nRule: Redis for features and durability. Memcached for raw throughput.",
          },
          {
            q: "Where and how do you implement Message Queues in backend architecture?",
            a: "Message queues decouple producers from consumers, enabling async processing and absorbing traffic spikes.\n\nWhen to use:\n• Long-running tasks that shouldn't block the HTTP response (email sending, PDF generation, image processing)\n• Spike absorption: Queue orders during a flash sale; workers process at a steady rate\n• Retry logic: Failed jobs go back to the queue\n\nPopular options:\n• Redis/BullMQ: Simple queues within Node.js ecosystem\n• RabbitMQ: Complex routing, fanout exchanges\n• Kafka: High-throughput event streaming, replay\n• AWS SQS: Managed, serverless",
          },
          {
            q: "Design a URL shortener at a high level.",
            a: "1. API endpoints:\n   POST /shorten → { shortCode } given a longUrl\n   GET /{shortCode} → 301/302 redirect to longUrl\n\n2. Data model:\n   { shortCode, longUrl, createdAt, clicks, userId }\n\n3. Short code generation:\n   • Hash (MD5/SHA256) of the long URL → take first 7 chars\n   • Or: Base62 encode an auto-increment ID\n\n4. Scale:\n   • Cache shortCode → longUrl in Redis (TTL = 24h)\n   • Read replicas for the database (reads >> writes)\n   • CDN for the redirect service\n\n5. Analytics: Increment click counter asynchronously via a queue.",
          },
        ],
      },
    ],
  },

  /* ═══════════════════════════════════════════════════════════════════════════
     TRACK 3 — REACT
  ═══════════════════════════════════════════════════════════════════════════ */
  {
    id: "react",
    label: "React.js",
    icon: "⚛️",
    color: "var(--cyan)",
    accent: "[--trackAccent:var(--cyan)]",
    dimAccent: "[--trackDim:var(--cyanDim)]",
    sections: [
      {
        id: "react-core",
        label: "Core Concepts",
        icon: "🧠",
        questions: [
          {
            q: "What is the virtual DOM and why does React use it?",
            a: "The virtual DOM is a lightweight JavaScript representation of the real DOM that React maintains in memory.\n\nWhy:\n1. Direct DOM manipulation is expensive.\n2. State changes → virtual DOM tree is updated in memory.\n3. React diffs new vDOM against old vDOM (reconciliation).\n4. Only the minimum DOM changes are applied ('patching').\n\nNote: Modern React (concurrent mode) uses the Fiber architecture that can pause, resume, and prioritize rendering work.",
          },
          {
            q: "Explain React's reconciliation algorithm (the 'diffing' algorithm).",
            a: "React uses a heuristic O(n) diffing algorithm:\n1. Different types: If root type changes (div → span), unmount old tree and mount new one.\n2. Same type DOM element: Update changed attributes only.\n3. Same type component: Update the component instance (call render), keep state.\n4. Lists: Use key prop to match old and new list items. Without keys, React assumes items at the same position are the same — causing bugs.\n\nReact's diffing is O(n) not O(n³) because it never reconciles across different tree levels.",
          },
          {
            q: "What are React hooks? Why were they introduced?",
            a: "Hooks are functions that let you 'hook into' React state and lifecycle from function components:\n• useState: Local state\n• useEffect: Side effects (data fetching, subscriptions, DOM manipulation)\n• useContext: Context values\n• useRef: Mutable refs without re-renders\n• useMemo/useCallback: Memoization\n\nWhy introduced (React 16.8): Class components had problems — HOCs created 'wrapper hell', lifecycle methods mixed unrelated concerns, and class this binding was confusing. Hooks enable composable, reusable stateful logic.",
          },
          {
            q: "Explain useState vs. useReducer. When to use each?",
            a: "useState: Simple primitive or object state.\nconst [count, setCount] = useState(0);\n\nuseReducer: Complex state with multiple sub-values or complex transitions.\nconst [state, dispatch] = useReducer(reducer, initialState);\ndispatch({ type: 'INCREMENT' });\n\nUse useReducer when:\n• Next state depends on complex logic involving multiple fields.\n• Multiple actions update the same state.\n• State update logic needs to be tested independently.\n• You're reaching for multiple useState calls that always change together.",
          },
          {
            q: "Explain useEffect dependencies. Common mistakes?",
            a: "useEffect(fn, [deps]) — runs fn after every render where deps changed.\n\nCommon mistakes:\n1. Empty deps [] with stale closure: Using a variable in effect but not listing it — reads stale value.\n2. Object/array in deps: { a: 1 } !== { a: 1 } — creates infinite loop.\n3. Missing cleanup: Not returning cleanup function from subscriptions/timers — causes memory leaks.\n4. Async in useEffect: The effect fn can't be async. Pattern: call an inner async function.\n\nUse ESLint's exhaustive-deps rule to catch missing dependencies.",
          },
          {
            q: "What is React Context and when should you NOT use it for state management?",
            a: "Context provides a way to pass data through the component tree without prop drilling.\n\nconst ThemeCtx = createContext('dark');\n// Provider wraps tree:\n<ThemeCtx.Provider value='light'>\n// Consumer:\nconst theme = useContext(ThemeCtx);\n\nWhen NOT to use for state management:\n• Frequently changing values (e.g., real-time data): Every context change re-renders ALL consumers, even those that don't use the changed value.\n• Complex state with many transitions: Use Zustand, Redux Toolkit, or Jotai instead.\n\nContext is great for: theme, locale, authenticated user, feature flags — low-frequency updates.",
          },
        ],
      },
      {
        id: "react-perf",
        label: "Performance & Optimization",
        icon: "📈",
        questions: [
          {
            q: "Explain React.memo, useMemo, and useCallback.",
            a: "React.memo: HOC that prevents a component from re-rendering if its props haven't changed (shallow comparison).\nconst MyComp = React.memo(({ count }) => <div>{count}</div>);\n\nuseMemo: Memoizes an expensive computation result.\nconst sorted = useMemo(() => items.sort(), [items]);\n\nuseCallback: Memoizes a function reference (so it's stable across renders).\nconst handleClick = useCallback(() => doSomething(id), [id]);\n\nWhy: In React, every re-render creates new function/object references. Without memoization, child components that receive these as props re-render unnecessarily.",
          },
          {
            q: "What is code splitting and how does React support it?",
            a: "Code splitting breaks a large JavaScript bundle into smaller chunks loaded on demand.\n\nReact.lazy + Suspense:\nconst Dashboard = React.lazy(() => import('./Dashboard'));\n\nfunction App() {\n  return (\n    <Suspense fallback={<Spinner />}>\n      <Dashboard />\n    </Suspense>\n  );\n}\n\nThe Dashboard bundle is only downloaded when the component is first rendered.\n\nNext.js: Automatic code splitting per page. Dynamic imports:\nconst Chart = dynamic(() => import('./Chart'), { ssr: false });",
          },
          {
            q: "Explain React's key prop and why it matters for lists.",
            a: "The key prop helps React identify which items have changed, been added, or removed in a list.\n\nWithout keys:\n{items.map((item, i) => <Item data={item} />)} // React uses index as key\n// If you insert an item at position 0, React thinks ALL items changed\n\nWith stable keys:\n{items.map(item => <Item key={item.id} data={item} />)}\n// React correctly identifies which item was inserted\n\nRules:\n• Keys must be unique among siblings (not globally)\n• Don't use array index as key if the list is reorderable\n• Don't use random values (new key every render = full remount)",
          },
        ],
      },
      {
        id: "react-frameworks",
        label: "Frameworks & Ecosystem",
        icon: "⚖️",
        questions: [
          {
            q: "Why use Next.js over plain React?",
            a: "Next.js adds to plain React:\n• File-based routing (no react-router setup)\n• Server-Side Rendering (SSR) for better SEO and initial load\n• Static Site Generation (SSG) for pre-built pages\n• API routes (backend endpoints in the same codebase)\n• Image optimization, font optimization built-in\n• App Router with React Server Components (RSC)\n• Edge middleware\n\nUsed in this portfolio: SSR for SEO, integrated API routes, and React Server Components for zero-JS pages.",
          },
          {
            q: "What are React Server Components (RSC)? How do they differ from Client Components?",
            a: "Server Components run only on the server. They:\n• Have zero JavaScript shipped to the browser\n• Can directly access databases, file systems, secrets\n• Cannot use useState, useEffect, or browser APIs\n• Cannot have event handlers\n\nClient Components ('use client') run in the browser:\n• Can use all React hooks and browser APIs\n• JavaScript is bundled and sent to the browser\n\nPattern: Server Components for data fetching and layout. Client Components for interactivity. Compose them — a Server Component can render Client Components.",
          },
          {
            q: "React vs. Vue vs. Svelte — core differences.",
            a: "React: Virtual DOM, JSX, unidirectional data flow, large ecosystem. You manage state explicitly. Best for: complex apps, large teams.\n\nVue: Virtual DOM, template syntax, reactivity system (Proxy-based in Vue 3), options API + composition API. More opinionated. Best for: teams from traditional MVC.\n\nSvelte: Compiler-based (no virtual DOM). Compiles components to efficient vanilla JS at build time. Smaller bundles, reactivity via assignments. Best for: performance-critical apps, smaller teams.",
          },
          {
            q: "What is state management and when do you need a library like Redux/Zustand?",
            a: "State management handles shared application state that multiple components read and write.\n\nStart without a library:\n• useState for local component state\n• Context + useReducer for moderate shared state\n\nAdd a library when:\n• State is accessed by many unrelated components\n• State transitions are complex with many actions\n• You need middleware (logging, persistence, undo/redo)\n• DevTools for time-travel debugging are valuable\n\nZustand (modern choice):\nconst useStore = create(set => ({\n  count: 0,\n  increment: () => set(s => ({ count: s.count + 1 }))\n}));\n\nRedux Toolkit: Good for large teams with strict patterns.",
          },
        ],
      },
    ],
  },

  /* ═══════════════════════════════════════════════════════════════════════════
     TRACK 4 — PROJECT SPECIFIC (SANTRA CLI)
  ═══════════════════════════════════════════════════════════════════════════ */
  {
    id: "santra",
    label: "Santra CLI",
    icon: "🤖",
    color: "var(--purple)",
    accent: "[--trackAccent:var(--purple)]",
    dimAccent: "[--trackDim:var(--purpleDim)]",
    sections: [
      {
        id: "santra-arch",
        label: "Architecture & System Design",
        icon: "🏗️",
        questions: [
          {
            q: "Why did you choose a monorepo structure for Santra? Trade-offs vs. separate repos?",
            a: "The monorepo holds web, cli, core, and packages/* in one repo so that:\n1. Atomic changes — a change to @santra/shared types and the CLI consumer can ship in one commit.\n2. Shared tooling — single tsconfig.json, bun.lock, lint config, no drift between repos.\n3. Local package resolution — workspace:* links packages without publishing to npm.\n\nTrade-offs: Monorepo gives simpler local dev, shared CI/CD. Multi-repo gives better team isolation, independent release cycles, and cleaner ownership.",
          },
          {
            q: "Explain the layered architecture: shared → agent-runtime → core → cli.",
            a: "• shared: Pure types and schemas. No Node.js APIs. Can run anywhere (browser, server, edge).\n• agent-runtime: Execution engine. Knows about Node.js fs, HTTP, spawning processes. Implements BaseAgent, Swarm, tool runners.\n• core: High-level orchestration. The Runner class decides classification → swarm vs. single agent.\n• cli: User-facing. Reads config, manages auth headers, renders the TUI with Ink/React, calls Client which wraps Runner.\n\nshared is at the bottom — it's the stable contract every layer above relies on.",
          },
          {
            q: "Why does Runner wrap both BaseAgent and Swarm?",
            a: "Runner is a facade/mediator. The caller (CLI or web API) calls runner.run(options) and doesn't care whether a single-agent or multi-agent strategy is used. The shouldUseSwarm() method applies the decision. This makes it easy to A/B test the two modes, force single-agent for testing, or add new modes later.",
          },
          {
            q: "How does separating agents/ from packages/agent-runtime/ follow separation of concerns?",
            a: "• agents/ = WHAT the agents do (prompt text, tool lists, spawn permissions) — pure configuration/data.\n• agent-runtime/ = HOW agents execute (HTTP calls, SSE parsing, tool dispatch, retry logic) — pure infrastructure.\n\nA product designer could modify agents/prompts.ts without touching infrastructure. An infra engineer could refactor BaseAgent retry logic without touching agent prompts. They're independently testable concerns.",
          },
        ],
      },
      {
        id: "santra-ts",
        label: "TypeScript & Language Features",
        icon: "🔷",
        questions: [
          {
            q: "Why use a string literal union for ToolName instead of an enum?",
            a: "Advantages over enum:\n• Serialization: String literals serialize to JSON naturally. The XML tool-call protocol uses name='read_file' — a numeric enum would break this.\n• Open for extension: External agents can define new tool names without modifying a central enum.\n• Literal assignability: 'read_file' is directly assignable to ToolName — no ToolName.read_file indirection.\n• TypeScript discriminated unions work cleanly with string literals in switch cases.",
          },
          {
            q: "The AgentPhase is a discriminated union with 11 variants. How does type narrowing help?",
            a: "When you write if (phase.type === 'tool_call'), TypeScript narrows phase to { type: 'tool_call'; agentId: AgentId; call: ToolCallRequest }, making phase.call available without a cast.\n\nIn a switch(phase.type) with all cases covered + default: never, TypeScript enforces exhaustiveness — you MUST handle every variant or it's a compile error. This is used in the TUI to render different UI for each phase type.",
          },
          {
            q: "Explain (typeof AVAILABLE_MODELS)[number] — how does it create a type from an array?",
            a: "export const AVAILABLE_MODELS = ['01-ai/yi-large', 'meta/llama-3.1-8b-instruct'] as const;\nexport type AvailableModelId = (typeof AVAILABLE_MODELS)[number];\n\n1. typeof AVAILABLE_MODELS = the tuple type readonly ['01-ai/yi-large', ...]\n2. [number] = indexed access = union of all element types = '01-ai/yi-large' | 'meta/llama-3.1-8b-instruct' | ...\n\nThis gives you a type that's exactly the set of valid model IDs, without maintaining a separate type and array in sync.",
          },
          {
            q: "What is verbatimModuleSyntax: true and why does Bun require it?",
            a: "With verbatimModuleSyntax, TypeScript requires you to explicitly use 'import type' for type-only imports:\n✓ import type { AgentTemplate } from '@santra/shared';\n✗ import { AgentTemplate } from '@santra/shared'; // error — it's a type\n\nThis matters in a Bun/ESM environment because Bun doesn't strip type imports the same way tsc does. verbatimModuleSyntax ensures imports are written in a way that bundlers/runtimes handle correctly. It prevents runtime crashes from importing type-only exports as values.",
          },
          {
            q: "Explain noUncheckedIndexedAccess: true and its practical effect.",
            a: "Array and object index access returns T | undefined instead of T:\nconst [command] = process.argv.slice(2);\n// Without: command is string\n// With:    command is string | undefined\n\nThis forces you to handle the case where the array is empty. In the codebase, this is why you see:\nmessages.at(-1)?.content ?? ''\ninstead of:\nmessages[messages.length - 1].content\n\nIt eliminates a whole class of 'cannot read property of undefined' runtime errors at compile time.",
          },
        ],
      },
      {
        id: "santra-agents",
        label: "AI / LLM Agent System",
        icon: "🤖",
        questions: [
          {
            q: "Describe the Swarm pattern. How does the orchestrator decide when to delegate?",
            a: "The Swarm is a hierarchical multi-agent system:\n1. User request → Swarm.run() starts the orchestrator agent.\n2. Orchestrator analyzes the task and either handles it directly or delegates via spawn_agent/spawn_agents.\n3. Specialist agents execute focused subtasks and return output.\n4. Orchestrator synthesizes all outputs into the final response.\n\nDelegation rules from system prompt:\n• Use file-picker to locate files\n• Use reader to synthesize architecture\n• Use executor for code changes after context is gathered\n• Use reviewer to critique recent changes\n• Use thinker for hard architectural decisions\n\nThe orchestrator ALWAYS owns the final answer.",
          },
          {
            q: "Explain the single-responsibility principle behind each specialist agent.",
            a: "Agent | Responsibility | Tools allowed\nfile-picker | Find and read relevant files | fs read-only + search\nreader | Explain/synthesize codebase architecture | fs read-only + search\nexecutor | Implement code changes | fs read/write + str_replace\nreviewer | Critique recent work, flag bugs | None (context-only)\nthinker | Reason through hard decisions | None (reasoning-only)\n\nThis mirrors real-world separation: researcher, navigator, developer, code reviewer, and architect.",
          },
          {
            q: "Why does reviewer have almost no tools?",
            a: "The reviewer is given the conversation history and needs to critique it. It doesn't need to read files — they were already read by previous agents. Giving it write tools (str_replace, write_file) would be dangerous — it might 'fix' things on its own instead of reporting back. By restricting to set_output and task_completed, the reviewer is forced to only produce a textual critique.",
          },
          {
            q: "Explain the spawnableAgents constraint and why it prevents privilege escalation.",
            a: "spawnableAgents: ['file-picker', 'reader', 'executor', 'reviewer', 'thinker']\n\nBefore spawning a child, the Swarm checks:\nif (!template.spawnableAgents.includes(spec.agent)) return { error: `agent cannot spawn this` };\n\nThis prevents privilege escalation — a file-picker (read-only) can't spawn an executor that writes files. It enforces a strict hierarchy where only the orchestrator can delegate to specialists, and specialists cannot further sub-delegate.",
          },
          {
            q: "Difference between spawn_agent and spawn_agents?",
            a: "• spawn_agent: Spawn ONE agent, wait for it to complete, then continue. Sequential.\n• spawn_agents: Spawn MULTIPLE agents, all run in parallel (Promise.all), wait for all.\n\nWhen to use parallel (spawn_agents):\n• Gathering context from multiple independent areas simultaneously.\n• Running parallel reviews of different files.\n\nWhen to use sequential (spawn_agent):\n• The next agent needs output from the previous one (file-picker finds files → reader explains them).\n• Writing/editing (sequential to avoid race conditions on files).",
          },
          {
            q: "What is chain-of-thought prompting? Explain the THINKING_BLOCK strategy.",
            a: "Chain-of-thought (CoT) prompting instructs the model to reason explicitly before answering.\n\nTHINKING_BLOCK:\nThink step-by-step inside <think> tags:\n<think>\n1. What is the user's real goal?\n2. Do I need repo context?\n3. What evidence do I need before answering confidently?\n</think>\n\nThis:\n1. Improves accuracy — 'thinking out loud' avoids wrong conclusions.\n2. Enables better tool selection — model reasons about WHAT it needs before calling tools.\n3. Hidden from users — <think> tags are stripped by stripNonResponseMarkup().",
          },
          {
            q: "Explain maxToolIterations and why different agents get different limits.",
            a: "maxToolIterations caps how many LLM calls an agent can make:\n• thinker: 6 — pure reasoning, no tool loops needed\n• executor: 16 — may need multiple read-edit-verify cycles\n• orchestrator: 24 — full task orchestration, complex multi-step work\n• Default: 20 — programmatic agents\n\nWhen the limit is hit, the loop exits and whatever finalText was last set is returned.",
          },
        ],
      },
      {
        id: "santra-streaming",
        label: "Streaming & Parsing",
        icon: "⚡",
        questions: [
          {
            q: "Explain the SSE protocol. What does the data: prefix mean?",
            a: "Server-Sent Events is a one-way HTTP streaming protocol:\ndata: {\"type\":\"delta\",\"content\":\"Hello\"}\n\ndata: {\"type\":\"finish\"}\n\nEach event is prefixed with data: followed by the JSON payload. Events are separated by blank lines. parseSSELine() strips the prefix and parses the JSON. Simpler than WebSockets — works with standard HTTP/1.1.",
          },
          {
            q: "Why is { stream: true } important for TextDecoder?",
            a: "A multi-byte character (e.g., UTF-8 emoji 🎉 = 4 bytes) might arrive split across two chunks.\n\nWithout stream: true:\n• Chunk 1: [0xF0, 0x9F] → decoded as '?' (replacement character)\n• Chunk 2: [0x8E, 0x89] → two more replacement characters\n\nWith stream: true:\n• TextDecoder holds buffered incomplete byte sequences.\n• Waits for remaining bytes before emitting.\n\nCritical for SSE parsing — a data: line could be split across chunk boundaries.",
          },
          {
            q: "Describe the 5 StreamParser states and their transitions.",
            a: "1. idle: Normal text output. Looking for any opening tag. Emits text chunks.\n2. in_thinking: Inside <think>...</think>. Content emitted as { type: 'thinking' }. Stripped from final output.\n3. in_status: Inside <status>...</status>. Content is { type: 'status' } — brief progress updates.\n4. in_next: Inside <next>...</next>. Content is { type: 'next' } — next step narration.\n5. in_tool: Inside <tool_call>...</tool_call>. Accumulates JSON body and emits as { type: 'tool_call' }.\n\nState transitions happen on tag boundaries. Recovery handling exits a malformed state if a new recognized tag appears.",
          },
          {
            q: "What is 'recovery' in the StreamParser? Why is it needed?",
            a: "Recovery handles malformed model output where a closing tag is missing:\n<think>\nI should read the files.\n<tool_call name='read_file'>  ← no </think> before this!\n\nWithout recovery, the parser would be stuck in in_thinking consuming the <tool_call> as thinking content.\n\nfindRecoveryTagIndex() checks if a KNOWN TAG START appears in the buffer while in a different state. If <tool_call appears while in in_thinking, the parser exits thinking state and transitions to in_tool. The tag itself acts as the 'close' for the previous state.",
          },
        ],
      },
      {
        id: "santra-tools",
        label: "Tool Execution",
        icon: "🔧",
        questions: [
          {
            q: "Enumerate all 22 tools by category.",
            a: "Read-only fs: read_file, list_directory, search_files, search_text, code_search, read_subtree, glob, get_cwd\n\nWrite fs: write_file, str_replace, apply_patch\n\nAgent lifecycle: spawn_agent, spawn_agents, task_completed, set_output, set_messages, lookup_agent_info\n\nPlanning/meta: write_todos, suggest_followups\n\nUser interaction: ask_user\n\nExternal: web_search, read_docs\n\nTerminal: run_terminal_command",
          },
          {
            q: "Why does str_replace require exact match? Risks of fuzzy matching?",
            a: "Exact match is safer because:\n1. Uniqueness: Only the intended location is changed.\n2. Loud failure: If old_string doesn't match, the tool fails loudly rather than silently.\n3. Predictability: Diffs can be verified precisely.\n\nRisks of fuzzy matching:\n• Could replace whitespace-normalized code and break indentation-sensitive languages (Python, YAML).\n• Could replace 'similar' code in the wrong function/class.\n• Silent data corruption with no error — the model wouldn't know the wrong location was changed.",
          },
          {
            q: "When should an agent use write_file vs. str_replace?",
            a: "• str_replace: Surgical edit to an existing file. Preferred — minimal surface, only changed lines are at risk.\n• write_file: New files OR complete rewrites. When change is so extensive that multiple str_replace calls would be needed.\n\nRule: If you'd use a diff (change < 30% of file) → str_replace. If writing from scratch or restructuring completely → write_file.\n\nThe executor's prompt: 'For NEW files or FULL rewrites → write_file. For EXISTING files → str_replace (preferred).'",
          },
          {
            q: "Explain read_subtree and why a character budget matters with LLMs.",
            a: "read_subtree recursively reads an entire directory tree up to max_chars total characters (default 12,000).\n\nWhy a character budget? LLMs have a finite context window (128k tokens ≈ 500k chars). Sending too much:\n1. Exceeds the context limit → API error or truncation.\n2. Dilutes attention — model may miss important details buried in a sea of text.\n3. Increases cost and latency proportionally.\n\nThe 12,000-char default is for quick exploration. For deep reading, read_file handles individual files (40,000-byte limit each).",
          },
        ],
      },
      {
        id: "santra-resilience",
        label: "Error Handling & Resilience",
        icon: "🛡️",
        questions: [
          {
            q: "How does the HTTP 429 retry with exponential backoff work?",
            a: "When the LLM API returns 429 (rate limited):\n1. Exponential backoff: Wait 2^attempt * 1000ms (capped at 30s).\n2. Abortable sleep using sleepMs(ms, signal) — if user aborts while waiting, sleep cancels immediately.\n3. Max 5 retries before giving up.\n\nThe abortable sleep is critical — you don't want the user waiting 30 seconds after pressing Escape.",
          },
          {
            q: "Explain the AbortSignal pattern and AbortSignal.any().",
            a: "AbortSignal is the Web API mechanism for cancellation. The code combines two signals:\nAbortSignal.any([abortSignal, timeoutController.signal])\n\n• abortSignal: User pressed Escape/Ctrl+C in the TUI\n• timeoutController.signal: 2-minute hard timeout per LLM call\n\nAbortSignal.any() creates a new signal that aborts when ANY of the input signals abort — a logical OR for cancellation.",
          },
          {
            q: "How does error boundary work at the tool execution level?",
            a: "Each tool call is wrapped in try/catch:\n• If a tool throws, the error message is returned as a tool_result (not propagated to the caller).\n• The LLM sees the error message and can decide to retry, try a different tool, or explain the failure.\n• This prevents a single bad tool call (e.g., reading a non-existent file) from crashing the entire agent run.\n\nPattern: errors as data, not exceptions. The agent pipeline is self-healing for tool failures.",
          },
        ],
      },
      {
        id: "santra-classifier",
        label: "Prompt Classification",
        icon: "🔀",
        questions: [
          {
            q: "Why classify prompts into 3 buckets instead of sending everything to the agent?",
            a: "1. simple_chat: Skip the system prompt entirely, reply in one sentence. 'hi' → 'Hey! What can I help you with?'\n2. direct_answer: Use a trimmed system prompt, no tools, no file inspection.\n3. agent_task: Full agent pipeline with tools, file access, swarm delegation.\n\nWithout classification, every 'hi' would trigger a full agent run — wasting tokens, adding latency, giving an oddly formal response to a casual greeting.",
          },
          {
            q: "Why does the classifier 'err towards agent_task'?",
            a: "False positive (routing agent_task through agent when it could be direct_answer): Agent reads files unnecessarily. Harmless to the user's goal.\n\nFalse negative (routing a real agent_task as direct_answer): Agent answers without reading files → wrong answers based on hallucinated file paths. BREAKS FUNCTIONALITY.\n\nThe cost of a false negative is much higher than a false positive. So the classifier defaults to agent_task for any ambiguous case.",
          },
          {
            q: "Explain SOFT_CONSTRUCTION_VERB_RE.test() && CODE_OBJECT_RE.test() — the combined rule.",
            a: "CODE_OBJECT_RE matches: component|function|hook|class|method|module|test|spec|service|controller|route|endpoint|middleware|schema|model|migration|interface|type|enum\n\nCombined rule: 'A soft construction verb PLUS a code-object noun = agent task.'\n✅ 'create a new React component' → agent_task (create + component)\n✅ 'write a function to sort an array' → agent_task (write + function)\n❌ 'write me an essay about testing' → direct_answer (write + essay, not a code object)\n\nThis prevents routing 'write me a haiku' through the full agent pipeline.",
          },
        ],
      },
    ],
  },
]

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function totalInTrack(track: Track) {
  return track.sections.reduce((s, sec) => s + sec.questions.length, 0)
}

function totalReviewedInTrack(track: Track, reviewed: Set<string>) {
  return track.sections.reduce((s, sec) => {
    return s + sec.questions.filter((_, i) => reviewed.has(`${sec.id}-${i}`)).length
  }, 0)
}

/* ─── Theme Toggle ───────────────────────────────────────────────────────── */
function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => { setMounted(true) }, [])
  const active = mounted ? (resolvedTheme ?? "dark") : "dark"

  return (
    <div className="flex items-center rounded-full border border-[var(--border2)] bg-[var(--bg3)] p-[3px]" role="group" aria-label="Theme toggle">
      <button type="button" aria-label="Dark mode" onClick={() => setTheme("dark")}
        className={cn("inline-flex h-[26px] w-[30px] items-center justify-center rounded-full bg-transparent text-[var(--muted)]", active === "dark" && "bg-[var(--bg)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.2)]")}>
        <Moon className="h-3.5 w-3.5 stroke-[1.8]" />
      </button>
      <button type="button" aria-label="Light mode" onClick={() => setTheme("light")}
        className={cn("inline-flex h-[26px] w-[30px] items-center justify-center rounded-full bg-transparent text-[var(--muted)]", active === "light" && "bg-[var(--bg)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.2)]")}>
        <SunMedium className="h-3.5 w-3.5 stroke-[1.8]" />
      </button>
    </div>
  )
}

/* ─── Q&A Card ────────────────────────────────────────────────────────────── */
function QACard({
  qa,
  index,
  sectionId,
  reviewed,
  onToggleReviewed,
}: {
  qa: QA
  index: number
  sectionId: string
  reviewed: boolean
  onToggleReviewed: () => void
}) {
  const [open, setOpen] = React.useState(false)
  const cardId = `${sectionId}-q${index}`

  return (
    <div
      id={cardId}
      className={cn(
        "rounded-xl border transition-all duration-200",
        open
          ? "border-[var(--trackAccent)] bg-[var(--bg)]"
          : "border-[var(--border2)] bg-[var(--bg2)] hover:border-[var(--trackAccent)]/50",
        reviewed && "border-l-[3px] border-l-[var(--green)]"
      )}
    >
      <button
        type="button"
        className="flex w-full items-start gap-3 px-5 py-4 text-left"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="mt-[2px] shrink-0 font-mono text-[11px] text-[var(--muted)]">
          Q{index + 1}
        </span>
        <span className="flex-1 text-sm font-medium leading-[1.55] text-[var(--text)]">
          {qa.q}
        </span>
        <ChevronDown
          className={cn(
            "mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="border-t border-[var(--border2)] px-5 py-4">
          <div className="mb-1 font-mono text-[10px] tracking-[1.5px] text-[var(--trackAccent)] uppercase">
            Answer
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-[1.75] text-[var(--muted2)]">
            {qa.a}
          </pre>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleReviewed() }}
            className={cn(
              "mt-4 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-all",
              reviewed
                ? "border-[var(--green)] text-[var(--green)] hover:bg-[var(--greenDim)]"
                : "border-[var(--border2)] text-[var(--muted)] hover:border-[var(--green)] hover:text-[var(--green)]"
            )}
          >
            {reviewed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
            {reviewed ? "Reviewed" : "Mark as reviewed"}
          </button>
        </div>
      )}
    </div>
  )
}

/* ─── Section within a Track ─────────────────────────────────────────────── */
function SectionBlock({
  section,
  reviewedSet,
  onToggleReviewed,
  query,
}: {
  section: SubSection
  reviewedSet: Set<string>
  onToggleReviewed: (key: string) => void
  query: string
}) {
  const filtered = query
    ? section.questions.filter(
        (qa) =>
          qa.q.toLowerCase().includes(query.toLowerCase()) ||
          qa.a.toLowerCase().includes(query.toLowerCase())
      )
    : section.questions

  if (!filtered.length) return null

  const reviewedCount = section.questions.filter((_, i) =>
    reviewedSet.has(`${section.id}-${i}`)
  ).length

  return (
    <div id={section.id} className="mb-8 scroll-mt-[90px]">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-base">{section.icon}</span>
        <span className="font-semibold text-[var(--text)]">{section.label}</span>
        <div className="ml-2 flex items-center gap-1.5">
          <div className="h-1 w-24 rounded-full bg-[var(--bg3)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--trackAccent)] transition-all duration-500 opacity-80"
              style={{ width: `${section.questions.length > 0 ? (reviewedCount / section.questions.length) * 100 : 0}%` }}
            />
          </div>
          <span className="font-mono text-[10px] text-[var(--muted)]">
            {reviewedCount}/{section.questions.length}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {filtered.map((qa) => {
          const originalIndex = section.questions.indexOf(qa)
          const key = `${section.id}-${originalIndex}`
          return (
            <QACard
              key={key}
              qa={qa}
              index={originalIndex}
              sectionId={section.id}
              reviewed={reviewedSet.has(key)}
              onToggleReviewed={() => onToggleReviewed(key)}
            />
          )
        })}
      </div>
    </div>
  )
}

/* ─── Track Tab Panel ────────────────────────────────────────────────────── */
function TrackPanel({
  track,
  reviewedSet,
  onToggleReviewed,
  query,
}: {
  track: Track
  reviewedSet: Set<string>
  onToggleReviewed: (key: string) => void
  query: string
}) {
  const visibleSections = track.sections.filter((sec) => {
    if (!query) return true
    return sec.questions.some(
      (qa) =>
        qa.q.toLowerCase().includes(query.toLowerCase()) ||
        qa.a.toLowerCase().includes(query.toLowerCase())
    )
  })

  if (!visibleSections.length) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="mb-3 text-4xl">🔍</div>
        <div className="mb-1 font-display text-lg font-bold text-[var(--text)]">No results</div>
        <p className="text-sm text-[var(--muted)]">Try a different search term</p>
      </div>
    )
  }

  return (
    <div>
      {visibleSections.map((section) => (
        <SectionBlock
          key={section.id}
          section={section}
          reviewedSet={reviewedSet}
          onToggleReviewed={onToggleReviewed}
          query={query}
        />
      ))}
    </div>
  )
}

/* ─── Main Export ────────────────────────────────────────────────────────── */
export function InterviewPrep() {
  const [activeTrack, setActiveTrack] = React.useState<string>("js")
  const [query, setQuery] = React.useState("")
  const [reviewed, setReviewed] = React.useState<Set<string>>(() => new Set())

  const toggleReviewed = React.useCallback((key: string) => {
    setReviewed((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const currentTrack = TRACKS.find((t) => t.id === activeTrack) ?? TRACKS[0]!
  const totalQ = TRACKS.reduce((s, t) => s + totalInTrack(t), 0)
  const reviewedCount = reviewed.size

  return (
    <div
      className={cn(
        "relative isolate min-h-screen overflow-x-hidden bg-[var(--bg)] font-sans text-base leading-[1.7] text-[var(--text)]",
        "[--bg2:#f2f0ea] [--bg3:#e8e5dc] [--bg:#faf9f5] [--border2:#c2bfb4] [--border:#d8d5cc]",
        "[--cyan:#009981] [--cyanDim:#e8f7f4] [--cyanBorder:#b2e5da]",
        "[--green:#1a9e5f] [--greenDim:#edf7f2] [--greenBorder:#a8dfc4]",
        "[--amber:#b45309] [--amberDim:#fef9ec] [--amberBorder:#f5d9a0]",
        "[--purple:#7c3aed] [--purpleDim:#f5f3ff] [--purpleBorder:#c4b5fd]",
        "[--muted2:#55534c] [--muted:#8a887e] [--navBg:rgb(250_249_245_/_0.92)] [--text:#1a1917]",
        "dark:[--bg2:#111113] dark:[--bg3:#18181c] dark:[--bg:#0a0a0b] dark:[--border2:#2e2e34] dark:[--border:#222226]",
        "dark:[--cyan:#00e5c8] dark:[--cyanDim:#012e28] dark:[--cyanBorder:#024d43]",
        "dark:[--green:#4ade80] dark:[--greenDim:#052e16] dark:[--greenBorder:#166534]",
        "dark:[--amber:#fbbf24] dark:[--amberDim:#1a1000] dark:[--amberBorder:#78350f]",
        "dark:[--purple:#a78bfa] dark:[--purpleDim:#1e0a3a] dark:[--purpleBorder:#5b21b6]",
        "dark:[--muted2:#9998a8] dark:[--muted:#6b6a75] dark:[--navBg:rgb(10_10_11_/_0.88)] dark:[--text:#f0efe8]",
        "before:pointer-events-none before:fixed before:inset-0 before:z-0 before:bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] before:bg-[size:48px_48px] before:opacity-[0.3] dark:before:opacity-[0.18]"
      )}
    >
      {/* ── NAV ── */}
      <nav className="fixed inset-x-0 top-0 z-50 flex h-15 items-center justify-between border-b border-[var(--border)] bg-[var(--navBg)] px-5 backdrop-blur-[14px] md:px-10">
        <Link href="/" className="font-mono text-[13px] tracking-[0.05em] text-[var(--cyan)]">
          sm.
        </Link>
        <div className="hidden items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[var(--muted)] md:flex">
          <Link href="/guidebooks" className="hover:text-[var(--cyan)] transition-colors">Guidebooks</Link>
          <span>/</span>
          <span className="text-[var(--muted2)]">Interview Prep</span>
        </div>
        <ThemeToggle />
      </nav>

      {/* ── CONTENT ── */}
      <div className="relative z-1 mx-auto max-w-[900px] px-4 pt-[76px] pb-24 md:px-10">

        {/* ── HERO ── */}
        <div className="pt-10 pb-8">
          <div className="mb-3 flex items-center gap-2 font-mono text-[11px] tracking-[3px] text-[var(--cyan)] uppercase">
            <BookOpen className="h-3.5 w-3.5" />
            Interview Prep
          </div>
          <h1 className="mb-3 font-display text-[clamp(30px,4.5vw,52px)] leading-[1.1] tracking-[-2px] text-[var(--text)]">
            Interview Questions{" "}
            <em className="not-italic text-[var(--muted2)]">& Answers</em>
          </h1>
          <p className="mb-6 max-w-[540px] text-[15px] leading-[1.7] text-[var(--muted2)]">
            Organized into 4 tracks — JavaScript, Node.js, React.js, and the Santra CLI project.
            Click any question to reveal the answer. Mark reviewed to track your progress.
          </p>

          {/* Global progress bar */}
          <div className="flex items-center gap-3">
            <div className="h-2 w-48 rounded-full bg-[var(--bg3)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--amber)] via-[var(--cyan)] to-[var(--purple)] transition-all duration-700"
                style={{ width: `${(reviewedCount / totalQ) * 100}%` }}
              />
            </div>
            <span className="font-mono text-[12px] text-[var(--muted)]">
              {reviewedCount}/{totalQ} reviewed
            </span>
          </div>
        </div>

        {/* ── TRACK TABS ── */}
        <div className="mb-6 flex flex-wrap gap-2">
          {TRACKS.map((track) => {
            const trackTotal = totalInTrack(track)
            const trackReviewed = totalReviewedInTrack(track, reviewed)
            const isActive = activeTrack === track.id
            return (
              <button
                key={track.id}
                type="button"
                id={`tab-${track.id}`}
                onClick={() => { setActiveTrack(track.id); setQuery("") }}
                className={cn(
                  "group flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left transition-all duration-200",
                  isActive
                    ? "border-[var(--trackAccent)] bg-[var(--trackDim)] text-[var(--trackAccent)] shadow-[0_0_0_3px_var(--trackAccent)]/10"
                    : "border-[var(--border2)] bg-[var(--bg2)] text-[var(--muted)] hover:border-[var(--border)] hover:bg-[var(--bg3)] hover:text-[var(--text)]",
                  track.accent,
                  track.dimAccent
                )}
              >
                <span className="text-lg leading-none">{track.icon}</span>
                <div>
                  <div className={cn("text-sm font-semibold leading-tight", isActive ? "text-[var(--trackAccent)]" : "text-[var(--text)]")}>
                    {track.label}
                  </div>
                  <div className="font-mono text-[10px] text-[var(--muted)]">
                    {trackReviewed}/{trackTotal}
                  </div>
                </div>
                {trackReviewed > 0 && (
                  <div className="ml-auto h-1.5 w-12 overflow-hidden rounded-full bg-[var(--bg3)]">
                    <div
                      className="h-full rounded-full bg-[var(--trackAccent)] opacity-70 transition-all"
                      style={{ width: `${(trackReviewed / trackTotal) * 100}%` }}
                    />
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* ── SEARCH ── */}
        <div className="mb-6 relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            id="interview-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search in ${currentTrack.label}…`}
            className="w-full rounded-xl border border-[var(--border2)] bg-[var(--bg2)] py-3 pl-10 pr-10 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--trackAccent)] focus:outline-none transition-colors"
            style={{ "--trackAccent": currentTrack.color } as React.CSSProperties}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* ── TRACK PANEL ── */}
        <div className={cn(currentTrack.accent, currentTrack.dimAccent)}>
          <TrackPanel
            key={currentTrack.id}
            track={currentTrack}
            reviewedSet={reviewed}
            onToggleReviewed={toggleReviewed}
            query={query}
          />
        </div>
      </div>

      {/* ── FOOTER ── */}
      <footer className="relative z-1 border-t border-[var(--border)] px-6 pt-[60px] pb-10 text-center font-mono text-[13px] text-[var(--muted)] md:px-20 [&_span]:text-[var(--cyan)]">
        <div className="mx-auto max-w-[900px]">
          <p>© 2026 <span>Sagar Mandal</span>. Full Stack & AI Engineer.</p>
        </div>
      </footer>
    </div>
  )
}
