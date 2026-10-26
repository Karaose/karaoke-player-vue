# Project Coding Rules

This document defines coding standards that apply to both karaose-editor and karaoke-player-vue projects.

## Code Generation Rules

1. **No Test Generation**: When generating code, do not create or apply any tests.

2. **If Block Formatting**: All if blocks must have a newline at the end to finish the block.

3. **Variable Grouping**: When variables are placed together, group related variables that should stick together. Otherwise, separate them with newlines.

4. **SCSS Block Formatting**: All SCSS blocks must have a newline at the bottom.

5. **Single-Line Logic Blocks**: For all logic blocks that have 1 line, wrap them in `{ }` and include a newline inside the block regardless.

## Examples

### If Block Formatting
```javascript
if (condition) {
  // code
}
```

### Variable Grouping
```javascript
// Related variables grouped together
const firstName = 'John';
const lastName = 'Doe';

const age = 30;
```

### SCSS Block Formatting
```scss
.container {
  display: flex;
  justify-content: center;
}
```

### Single-Line Logic Blocks
```javascript
if (condition) {
  doSomething();
}
```
