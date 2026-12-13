# Things to try

Each prompt can be pasted into a new thread. They are independent, so you can do them in any order.

## Fix a bug

These three are real bugs in the app. The tests pass anyway.

1. Sorting by title puts "all about love" at the very end. Find out why, fix it, and add a test.
2. If I type 500 as the pages read for Ficciones (174 pages), it says 287% and the bar runs out of its box. Fix it.
3. The average rating says 3.5, but I rated my books 5, 4 and 5. Fix it.

Try one in **Supervised** to see approvals, then look at the turn's changes in the Diff pane.

## Run agents in parallel

Start each of these in its own thread with **New worktree**. They touch some of the same files, so merging them is part of the exercise.

1. Add a dark theme that follows the system setting.
2. Add a button that exports my books as a CSV file.
3. Let me set a yearly reading goal and show my progress towards it in the header.

## Use the built-in browser

Run the **Dev** action, open the Browser panel, pick an element on the page and ask for a change to it. For example:

- Make this row easier to scan on a phone.
- Ask me before removing a book, and let me undo it.

Or have the agent do the looking: "Open the app in the browser, add a book, mark it finished, and tell me what feels awkward."

## Ask without changing anything

- Explain how a click on "Finished" ends up in `data/books.json`.
- What would break first if the shelf had 50,000 books? Don't change any code.

## Plan something bigger

- I want to keep notes and quotes for each book. Propose a plan and wait for my OK before you write code.
- Move storage from the JSON file to SQLite using `node:sqlite`, keeping my existing books.
