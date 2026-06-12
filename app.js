// --- INITIAL DATA SEED ---
const defaultBooks = [
    { book_id: "B01", title: "Harry Potter", author: "J.K. Rowling", category: "Fiction", price: 25.00, available: true },
    { book_id: "B02", title: "A Game of Thrones", author: "George R.R. Martin", category: "Fiction", price: 30.00, available: true },
    { book_id: "B03", title: "Introduction to Algorithms", author: "Thomas H. Cormen", category: "Technical", price: 85.00, available: true },
    { book_id: "B04", title: "Clean Code", author: "Robert C. Martin", category: "Technical", price: 45.00, available: false },
    { book_id: "B05", title: "The Hobbit", author: "J.R.R. Tolkien", category: "Fiction", price: 15.00, available: true },
    { book_id: "B06", title: "Bulk Fiction Dummy", author: "Anonymous", category: "Fiction", price: 10.00, available: true }
];

const defaultMembers = [
    { member_id: "M01", name: "Alice Smith", join_date: "2025-01-15" },
    { member_id: "M02", name: "Bob Jones", join_date: "2025-03-22" },
    { member_id: "M03", name: "Charlie Brown", join_date: "2026-02-10" }
];

const defaultIssues = [
    { issue_id: "I01", book_id: "B04", member_id: "M01", issue_date: "2026-05-10", due_date: "2026-05-24", return_date: null, fine_amount: 0 }
];

// --- DATABASE STATE INITIALIZATION ---
let books = JSON.parse(localStorage.getItem('lib_books')) || [...defaultBooks];
let members = JSON.parse(localStorage.getItem('lib_members')) || [...defaultMembers];
let issues = JSON.parse(localStorage.getItem('lib_issues')) || [...defaultIssues];

function saveState() {
    localStorage.setItem('lib_books', JSON.stringify(books));
    localStorage.setItem('lib_members', JSON.stringify(members));
    localStorage.setItem('lib_issues', JSON.stringify(issues));
    updateDashboardStats();
    populateDropdowns();
}

// --- LOGGING UTILITY ---
function logAction(msg) {
    const output = document.getElementById('log-output');
    output.innerText = `[${new Date().toLocaleTimeString()}] ${msg}\n` + output.innerText;
}

// --- CORE UI CONTROLS ---
function updateDashboardStats() {
    document.getElementById('stat-total-books').innerText = books.length;
    document.getElementById('stat-total-members').innerText = members.length;
    const avgPrice = books.length ? (books.reduce((sum, b) => sum + b.price, 0) / books.length) : 0;
    document.getElementById('stat-avg-price').innerText = `$${avgPrice.toFixed(2)}`;
}

function populateDropdowns() {
    const memSelect = document.getElementById('issue-member-select');
    const bookSelect = document.getElementById('issue-book-select');
    const issueSelect = document.getElementById('fine-issue-select');
    const deleteSelect = document.getElementById('delete-book-select');

    memSelect.innerHTML = members.map(m => `<option value="${m.member_id}">${m.name} (${m.member_id})</option>`).join('');
    
    // Available books for issue
    bookSelect.innerHTML = books.filter(b => b.available).map(b => `<option value="${b.book_id}">${b.title}</option>`).join('');
    if(bookSelect.innerHTML === '') bookSelect.innerHTML = '<option value="">No books available</option>';
    
    // All books for deletion tracking
    deleteSelect.innerHTML = books.map(b => `<option value="${b.book_id}">${b.title} (${b.book_id})</option>`).join('');
    if(deleteSelect.innerHTML === '') deleteSelect.innerHTML = '<option value="">No books in system</option>';

    issueSelect.innerHTML = issues.filter(i => !i.return_date).map(i => `<option value="${i.issue_id}">Issue ${i.issue_id} (Book: ${i.book_id})</option>`).join('');
}

function renderTable(headers, rows) {
    const thead = document.getElementById('table-headers');
    const tbody = document.getElementById('table-body');
    
    thead.innerHTML = headers.map(h => `<th>${h}</th>`).join('');
    if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${headers.length}">No Records Found (Empty Resultset)</td></tr>`;
        return;
    }
    tbody.innerHTML = rows.map(row => {
        return `<tr>${headers.map(h => `<td>${row[h] !== undefined ? row[h] : 'NULL'}</td>`).join('')}</tr>`;
    }).join('');
}

// --- TRIGGER SIMULATIONS ---
function executeTriggerAvailabilityUpdate(bookId, status) {
    const book = books.find(b => b.book_id === bookId);
    if (book) {
        book.available = status;
        logAction(`🔥 TRIGGER FIRED: AFTER UPDATE ON books. Availability status for Book ${bookId} set to ${status}.`);
    }
}

function executeTriggerFineCalculation(issueObj) {
    const today = new Date();
    const dueDate = new Date(issueObj.due_date);
    if (today > dueDate) {
        const diffTime = Math.abs(today - dueDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        issueObj.fine_amount = diffDays * 2;
        logAction(`🔥 TRIGGER FIRED: BEFORE UPDATE ON issues. Calculated fine value: $${issueObj.fine_amount}.`);
    } else {
        issueObj.fine_amount = 0;
        logAction(`🔥 TRIGGER FIRED: Fine evaluated. Record remains at $0.`);
    }
}

// --- INSERT OPERATION ---
function executeInsertBook() {
    const title = document.getElementById('insert-title').value.trim();
    const author = document.getElementById('insert-author').value.trim();
    const category = document.getElementById('insert-category').value;
    const price = parseFloat(document.getElementById('insert-price').value);

    if (!title || !author || isNaN(price)) {
        alert("SQL Error: NOT NULL constraint violation. Please fill in fields correctly.");
        return;
    }

    const nextIdNum = books.reduce((max, b) => {
        const idNum = parseInt(b.book_id.replace('B', ''));
        return idNum > max ? idNum : max;
    }, 0) + 1;
    const newBookId = "B" + String(nextIdNum).padStart(2, '0');

    const newBook = { book_id: newBookId, title: title, author: author, category: category, price: price, available: true };
    books.push(newBook);
    
    logAction(`📥 QUERY EXECUTION: INSERT INTO books VALUES ('${newBookId}', '${title}', '${author}', '${category}', ${price}, true);`);
    
    saveState();
    document.getElementById('insert-title').value = '';
    document.getElementById('insert-author').value = '';
    document.getElementById('insert-price').value = '';
    
    const currentQuery = document.getElementById('query-dropdown').value || 'q1';
    document.getElementById('query-dropdown').value = currentQuery;
    runSelectedQuery();
}

// --- STORED PROCEDURES SIMULATIONS ---
function executeIssueBook() {
    const memberId = document.getElementById('issue-member-select').value;
    const bookId = document.getElementById('issue-book-select').value;

    if (!bookId || !memberId) {
        alert("Invalid selections or inventory depleted.");
        return;
    }

    const newIssueId = "I" + String(issues.length + 1).padStart(2, '0');
    const todayStr = new Date().toISOString().split('T')[0];
    
    const targetDueDate = new Date();
    targetDueDate.setDate(targetDueDate.getDate() + 14);
    const dueStr = targetDueDate.toISOString().split('T')[0];

    const newIssue = {
        issue_id: newIssueId,
        book_id: bookId,
        member_id: memberId,
        issue_date: todayStr,
        due_date: dueStr,
        return_date: null,
        fine_amount: 0
    };

    issues.push(newIssue);
    logAction(`📦 STORED PROCEDURE EXECUTION: call sp_issue_book('${bookId}', '${memberId}') successfully executed.`);
    
    executeTriggerAvailabilityUpdate(bookId, false);
    saveState();
    runSelectedQuery();
}

function executeCalculateFine() {
    const issueId = document.getElementById('fine-issue-select').value;
    const issueRecord = issues.find(i => i.issue_id === issueId);
    
    if(!issueRecord) {
        alert("Select an active transaction instance.");
        return;
    }
    
    logAction(`📦 STORED PROCEDURE EXECUTION: call sp_calculate_overdue_fine('${issueId}') initialized.`);
    executeTriggerFineCalculation(issueRecord);
    saveState();
    runSelectedQuery();
}

// --- DELETE OPERATION ---
function executeDeleteBook() {
    const bookId = document.getElementById('delete-book-select').value;
    if (!bookId) return;

    const isIssued = issues.some(i => i.book_id === bookId && !i.return_date);
    if (isIssued) {
        alert("SQL Error: FOREIGN KEY CONSTRAINT VIOLATION. Cannot delete an actively issued book!");
        logAction(`❌ SQL ERROR: DELETE FROM books WHERE book_id='${bookId}' failed. Foreign key matched active issue row.`);
        return;
    }

    books = books.filter(b => b.book_id !== bookId);
    logAction(`🗑️ QUERY EXECUTION: DELETE FROM books WHERE book_id = '${bookId}';`);
    
    saveState();
    runSelectedQuery();
}

// --- RELATIONAL QUERY ENGINE SWITCH ---
function runSelectedQuery() {
    const selection = document.getElementById('query-dropdown').value;
    const titleSpan = document.getElementById('query-title');
    
    if(!selection) return;
    titleSpan.innerText = document.getElementById('query-dropdown').options[document.getElementById('query-dropdown').selectedIndex].text;

    switch(selection) {
        case "q1":
            renderTable(["book_id", "title", "author", "category", "price", "available"], books);
            break;
            
        case "q2":
            renderTable(["book_id", "title", "author", "price"], books.filter(b => b.author === "J.K. Rowling"));
            break;
            
        case "q3":
            const innerJoin = [];
            issues.forEach(i => {
                const m = members.find(mem => mem.member_id === i.member_id);
                if(m) innerJoin.push({ issue_id: i.issue_id, member_id: m.member_id, name: m.name, issue_date: i.issue_date });
            });
            renderTable(["issue_id", "member_id", "name", "issue_date"], innerJoin);
            break;

        case "q4":
            const threeWayJoin = [];
            issues.forEach(i => {
                const m = members.find(mem => mem.member_id === i.member_id);
                const b = books.find(bk => bk.book_id === i.book_id);
                if(m && b) threeWayJoin.push({ issue_id: i.issue_id, member_name: m.name, book_title: b.title, due_date: i.due_date });
            });
            renderTable(["issue_id", "member_name", "book_title", "due_date"], threeWayJoin);
            break;

        case "q5":
            const groups = {};
            books.forEach(b => { groups[b.category] = (groups[b.category] || 0) + 1; });
            renderTable(["category", "total_books"], Object.keys(groups).map(cat => ({ category: cat, total_books: groups[cat] })));
            break;

        case "q6":
            const havingRows = [];
            const counts = {};
            books.forEach(b => { counts[b.category] = (counts[b.category] || 0) + 26; }); 
            Object.keys(counts).forEach(cat => {
                if(counts[cat] > 50) havingRows.push({ category: cat, total_simulated_books: counts[cat] });
            });
            renderTable(["category", "total_simulated_books"], havingRows);
            break;

        case "q7":
            const avg = books.length ? (books.reduce((sum, b) => sum + b.price, 0) / books.length) : 0;
            renderTable(["book_id", "title", "price"], books.filter(b => b.price > avg).map(b => ({...b, price: `$${b.price} (Avg: $${avg.toFixed(2)})`})));
            break;

        case "q8":
            const m02Count = issues.filter(i => i.member_id === "M02").length; 
            const corrResult = [];
            members.forEach(m => {
                const userCount = issues.filter(i => i.member_id === m.member_id).length;
                if(userCount > m02Count) corrResult.push({ member_id: m.member_id, name: m.name, books_borrowed: userCount });
            });
            renderTable(["member_id", "name", "books_borrowed"], corrResult);
            break;

        case "q9":
            const leftJoin = books.map(b => {
                const issuance = issues.find(i => i.book_id === b.book_id);
                return { book_id: b.book_id, title: b.title, issue_id: issuance ? issuance.issue_id : "NULL (Not Issued)" };
            });
            renderTable(["book_id", "title", "issue_id"], leftJoin);
            break;

        case "q10":
            renderTable(["book_id", "title", "category"], books.filter(b => !issues.some(i => i.book_id === b.book_id)));
            break;
    }
}

function resetDatabase() {
    localStorage.clear();
    books = [...defaultBooks];
    members = [...defaultMembers];
    issues = [...defaultIssues];
    saveState();
    logAction("⚠️ System Warning: DB State cleared. Reseeded schemas to factory default entries.");
    document.getElementById('query-dropdown').value = "q1";
    runSelectedQuery();
}

window.onload = () => {
    saveState();
    runSelectedQuery();
};