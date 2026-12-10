// ============================================================
// GLOBAL VARIABLES
// ============================================================


// Original CSV uploaded by the user
let originalCSV = null;


// Latest processed CSV
let currentCSV = null;


// Original file name
let originalFileName = "dataset.csv";


// History of all operations
let operationHistory = [];


// Currently selected file
let selectedFile = null;


// ============================================================
// DOM ELEMENTS
// ============================================================


const fileInput =
    document.getElementById("fileInput");


const uploadArea =
    document.getElementById("uploadArea");


const fileInfo =
    document.getElementById("fileInfo");


const datasetCard =
    document.getElementById("datasetCard");


const operationsCard =
    document.getElementById("operationsCard");


const historyCard =
    document.getElementById("historyCard");


const resultCard =
    document.getElementById("resultCard");


const resultContent =
    document.getElementById("resultContent");


const historyContent =
    document.getElementById("historyContent");


const loading =
    document.getElementById("loading");


const previewModal =
    document.getElementById("previewModal");


const previewContent =
    document.getElementById("previewContent");


const previewTitle =
    document.getElementById("previewTitle");


const previewInfo =
    document.getElementById("previewInfo");


// ============================================================
// FILE INPUT
// ============================================================


fileInput.addEventListener(
    "change",
    function () {

        if (
            this.files &&
            this.files.length > 0
        ) {

            selectedFile =
                this.files[0];

            handleFile(
                selectedFile
            );

        }

    }
);


// ============================================================
// DRAG & DROP
// ============================================================


uploadArea.addEventListener(
    "dragover",
    function (event) {

        event.preventDefault();

        uploadArea.classList.add(
            "dragover"
        );

    }
);


uploadArea.addEventListener(
    "dragleave",
    function () {

        uploadArea.classList.remove(
            "dragover"
        );

    }
);


uploadArea.addEventListener(
    "drop",
    function (event) {

        event.preventDefault();

        uploadArea.classList.remove(
            "dragover"
        );


        if (
            event.dataTransfer.files.length === 0
        ) {

            return;

        }


        selectedFile =
            event.dataTransfer.files[0];


        handleFile(
            selectedFile
        );

    }
);


// ============================================================
// HANDLE UPLOADED FILE
// ============================================================


function handleFile(file) {


    // Check extension

    if (
        !file.name
            .toLowerCase()
            .endsWith(".csv")
    ) {

        alert(
            "Please upload a CSV file."
        );

        return;

    }


    originalFileName =
        file.name;


    fileInfo.textContent =
        file.name;


    const reader =
        new FileReader();


    reader.onload =
        function (event) {


            // Store CSV in browser memory

            originalCSV =
                event.target.result;


            // Initially current data
            // is the original data

            currentCSV =
                originalCSV;


            // Clear previous history

            operationHistory = [];


            // Show application

            datasetCard.style.display =
                "block";


            operationsCard.style.display =
                "block";


            historyCard.style.display =
                "none";


            resultCard.style.display =
                "none";


            // Update statistics

            updateDatasetInfo(
                currentCSV
            );


        };


    reader.onerror =
        function () {

            alert(
                "Could not read the file."
            );

        };


    reader.readAsText(file);

}


// ============================================================
// RUN OPERATION
// ============================================================


async function runOperation(
    operation
) {


    // Make sure data exists

    if (!currentCSV) {

        alert(
            "Please upload a CSV file first."
        );

        return;

    }


    showLoading();


    try {


        // ----------------------------------------------------
        // Convert current CSV text into a File object
        // ----------------------------------------------------

        const blob =
            new Blob(
                [currentCSV],
                {
                    type: "text/csv"
                }
            );


        const file =
            new File(
                [blob],
                "current_data.csv",
                {
                    type: "text/csv"
                }
            );


        // ----------------------------------------------------
        // Create FormData
        // ----------------------------------------------------

        const formData =
            new FormData();


        formData.append(
            "file",
            file
        );


        // ----------------------------------------------------
        // Send current dataset to FastAPI
        // ----------------------------------------------------

        const response =
            await fetch(
                `/${operation}`,
                {
                    method: "POST",
                    body: formData
                }
            );


        // ----------------------------------------------------
        // Check response
        // ----------------------------------------------------

        if (!response.ok) {

            const errorText =
                await response.text();

            throw new Error(
                errorText ||
                `Server returned ${response.status}`
            );

        }


        // ----------------------------------------------------
        // Read JSON response
        // ----------------------------------------------------

        const result =
            await response.json();


        // ----------------------------------------------------
        // Update current CSV
        // ----------------------------------------------------

        if (result.csv !== undefined) {

            currentCSV =
                result.csv;

        }


        // ----------------------------------------------------
        // Store operation in browser memory
        // ----------------------------------------------------

        const historyItem = {

            operation:
                operation,

            csv:
                result.csv || currentCSV,

            result:
                result,

            time:
                new Date()
                    .toLocaleTimeString()

        };


        operationHistory.push(
            historyItem
        );


        // ----------------------------------------------------
        // Update UI
        // ----------------------------------------------------

        updateDatasetInfo(
            currentCSV
        );


        displayResult(
            operation,
            result
        );


        renderHistory();


    }
    catch (error) {


        showError(
            error.message
        );


    }
    finally {

        hideLoading();

    }

}


// ============================================================
// VALIDATE CURRENT DATA
// ============================================================


async function validateCurrentData() {


    if (!currentCSV) {

        alert(
            "Please upload a CSV file first."
        );

        return;

    }


    showLoading();


    try {


        const blob =
            new Blob(
                [currentCSV],
                {
                    type: "text/csv"
                }
            );


        const file =
            new File(
                [blob],
                "current_data.csv",
                {
                    type: "text/csv"
                }
            );


        const formData =
            new FormData();


        formData.append(
            "file",
            file
        );


        const response =
            await fetch(
                "/validate-data",
                {
                    method: "POST",
                    body: formData
                }
            );


        if (!response.ok) {

            throw new Error(
                `Server returned ${response.status}`
            );

        }


        const result =
            await response.json();


        displayValidationResult(
            result
        );


    }
    catch (error) {

        showError(
            error.message
        );

    }
    finally {

        hideLoading();

    }

}


// ============================================================
// DISPLAY OPERATION RESULT
// ============================================================


function displayResult(
    operation,
    result
) {


    resultCard.style.display =
        "block";


    const operationName =
        formatOperationName(
            operation
        );


    let html = `

        <div class="result-box">

            <p class="success">
                ✓ ${escapeHTML(
                    result.message ||
                    "Operation completed successfully."
                )}
            </p>

            <div class="result-grid">

    `;


    // Rows before

    if (
        result.rows_before !== undefined
    ) {

        html += `

            <div class="result-item">

                <span>
                    Rows Before
                </span>

                <strong>
                    ${result.rows_before}
                </strong>

            </div>

        `;

    }


    // Rows after

    if (
        result.rows_after !== undefined
    ) {

        html += `

            <div class="result-item">

                <span>
                    Rows After
                </span>

                <strong>
                    ${result.rows_after}
                </strong>

            </div>

        `;

    }


    // Rows removed

    if (
        result.rows_removed !== undefined
    ) {

        html += `

            <div class="result-item">

                <span>
                    Rows Removed
                </span>

                <strong>
                    ${result.rows_removed}
                </strong>

            </div>

        `;

    }


    // Outliers

    if (
        result.outliers_removed !== undefined
    ) {

        html += `

            <div class="result-item">

                <span>
                    Outliers Removed
                </span>

                <strong>
                    ${result.outliers_removed}
                </strong>

            </div>

        `;

    }


    // Missing values

    if (
        result.values_handled !== undefined
    ) {

        html += `

            <div class="result-item">

                <span>
                    Values Handled
                </span>

                <strong>
                    ${result.values_handled}
                </strong>

            </div>

        `;

    }


    // Columns removed

    if (
        result.columns_removed !== undefined
    ) {

        html += `

            <div class="result-item">

                <span>
                    Columns Removed
                </span>

                <strong>
                    ${result.columns_removed}
                </strong>

            </div>

        `;

    }


    // Current rows

    if (
        result.rows !== undefined
    ) {

        html += `

            <div class="result-item">

                <span>
                    Current Rows
                </span>

                <strong>
                    ${result.rows}
                </strong>

            </div>

        `;

    }


    // Current columns

    if (
        result.columns !== undefined
    ) {

        html += `

            <div class="result-item">

                <span>
                    Current Columns
                </span>

                <strong>
                    ${result.columns}
                </strong>

            </div>

        `;

    }


    html += `

            </div>


            <div class="final-actions">

                <button
                    class="preview-button"
                    onclick="previewCurrent()"
                >
                    👁 Preview This Result
                </button>


                <button
                    class="download-button"
                    onclick="downloadCurrentOperation()"
                >
                    ⬇ Download This Operation
                </button>

            </div>

        </div>

    `;


    resultContent.innerHTML =
        html;


    resultCard.scrollIntoView({
        behavior: "smooth"
    });

}


// ============================================================
// VALIDATION RESULT
// ============================================================


function displayValidationResult(
    result
) {


    resultCard.style.display =
        "block";


    const missingValues =
        result.missing_values || {};


    const negativeValues =
        result.negative_values || {};


    const dataTypes =
        result.data_types || {};


    let html = `

        <div class="result-box">

            <p class="success">
                ✓ Data validation completed.
            </p>

            <h3>
                Duplicate Rows
            </h3>

            <p>
                ${result.duplicate_rows || 0}
            </p>

            <br>

            <h3>
                Missing Values
            </h3>

            <pre>
${escapeHTML(
    JSON.stringify(
        missingValues,
        null,
        2
    )
)}
            </pre>

            <br>

            <h3>
                Data Types
            </h3>

            <pre>
${escapeHTML(
    JSON.stringify(
        dataTypes,
        null,
        2
    )
)}
            </pre>

            <br>

            <h3>
                Negative Values
            </h3>

            <pre>
${escapeHTML(
    JSON.stringify(
        negativeValues,
        null,
        2
    )
)}
            </pre>

        </div>

    `;


    resultContent.innerHTML =
        html;


    resultCard.scrollIntoView({
        behavior: "smooth"
    });

}


// ============================================================
// HISTORY
// ============================================================


function renderHistory() {


    if (
        operationHistory.length === 0
    ) {

        historyCard.style.display =
            "none";

        return;

    }


    historyCard.style.display =
        "block";


    let html = "";


    operationHistory.forEach(
        function (item, index) {


            const operationName =
                formatOperationName(
                    item.operation
                );


            const result =
                item.result;


            let statistics = "";


            if (
                result.rows_before !==
                undefined
            ) {

                statistics += `
                    Rows:
                    ${result.rows_before}
                    →
                    ${result.rows_after}
                `;

            }
            else if (
                result.columns_before !==
                undefined
            ) {

                statistics += `
                    Columns:
                    ${result.columns_before}
                    →
                    ${result.columns_after}
                `;

            }
            else if (
                result.values_handled !==
                undefined
            ) {

                statistics += `
                    Values handled:
                    ${result.values_handled}
                `;

            }
            else {

                statistics += `
                    Rows:
                    ${result.rows || "-"}
                    |
                    Columns:
                    ${result.columns || "-"}
                `;

            }


            html += `

                <div class="history-item">

                    <div class="history-header">

                        <div>

                            <div class="history-title">

                                ${index + 1}.
                                ${escapeHTML(
                                    operationName
                                )}

                            </div>

                        </div>


                        <div class="history-time">

                            ${item.time}

                        </div>

                    </div>


                    <div class="history-stats">

                        ${escapeHTML(
                            statistics
                        )}

                    </div>


                    <div class="history-actions">

                        <button
                            class="
                                history-button
                                history-preview
                            "
                            onclick="
                                previewOperation(${index})
                            "
                        >

                            👁 Preview

                        </button>


                        <button
                            class="
                                history-button
                                history-download
                            "
                            onclick="
                                downloadOperation(${index})
                            "
                        >

                            ⬇ Download

                        </button>

                    </div>

                </div>

            `;

        }
    );


    historyContent.innerHTML =
        html;

}


// ============================================================
// PREVIEW CURRENT DATA
// ============================================================


function previewCurrent() {


    if (!currentCSV) {

        return;

    }


    previewTitle.textContent =
        "Current Dataset";


    previewCSV(
        currentCSV
    );

}


// ============================================================
// PREVIEW OPERATION
// ============================================================


function previewOperation(
    index
) {


    const item =
        operationHistory[index];


    if (!item) {

        return;

    }


    previewTitle.textContent =
        formatOperationName(
            item.operation
        );


    previewCSV(
        item.csv
    );

}


// ============================================================
// CSV PREVIEW
// ============================================================


function previewCSV(
    csv
) {


    const rows =
        parseCSV(csv);


    if (
        rows.length === 0
    ) {

        previewContent.innerHTML =
            "<p>No data available.</p>";

        return;

    }


    const headers =
        rows[0];


    const dataRows =
        rows.slice(1, 21);


    previewInfo.textContent =
        `Showing first ${
            dataRows.length
        } rows of ${
            rows.length - 1
        } total rows`;


    let html = `

        <table class="preview-table">

            <thead>

                <tr>

    `;


    headers.forEach(
        function (header) {

            html += `

                <th>
                    ${escapeHTML(header)}
                </th>

            `;

        }
    );


    html += `

                </tr>

            </thead>

            <tbody>

    `;


    dataRows.forEach(
        function (row) {


            html += "<tr>";


            headers.forEach(
                function (_, columnIndex) {

                    const value =
                        row[columnIndex] ||
                        "";


                    html += `

                        <td>
                            ${escapeHTML(value)}
                        </td>

                    `;

                }
            );


            html += "</tr>";

        }
    );


    html += `

            </tbody>

        </table>

    `;


    previewContent.innerHTML =
        html;


    previewModal.classList.add(
        "show"
    );

}


// ============================================================
// CSV PARSER
// Handles commas inside quoted CSV fields
// ============================================================


function parseCSV(
    text
) {


    const rows = [];

    let row = [];

    let value = "";

    let insideQuotes = false;


    for (
        let i = 0;
        i < text.length;
        i++
    ) {


        const char =
            text[i];


        const nextChar =
            text[i + 1];


        // Double quote

        if (
            char === '"'
        ) {


            if (
                insideQuotes &&
                nextChar === '"'
            ) {

                value += '"';

                i++;

            }
            else {

                insideQuotes =
                    !insideQuotes;

            }

        }


        // Comma

        else if (
            char === "," &&
            !insideQuotes
        ) {

            row.push(value);

            value = "";

        }


        // New line

        else if (
            (
                char === "\n" ||
                char === "\r"
            ) &&
            !insideQuotes
        ) {


            if (
                char === "\r" &&
                nextChar === "\n"
            ) {

                i++;

            }


            row.push(value);

            rows.push(row);

            row = [];

            value = "";

        }


        else {

            value += char;

        }

    }


    // Last value

    if (
        value.length > 0 ||
        row.length > 0
    ) {

        row.push(value);

        rows.push(row);

    }


    return rows;

}


// ============================================================
// DOWNLOAD CURRENT FINAL CSV
// ============================================================


function downloadFinalCSV() {


    if (!currentCSV) {

        alert(
            "No processed data available."
        );

        return;

    }


    downloadCSV(
        currentCSV,
        "final_cleaned_data.csv"
    );

}


// ============================================================
// DOWNLOAD LATEST OPERATION
// ============================================================


function downloadCurrentOperation() {


    if (
        operationHistory.length === 0
    ) {

        return;

    }


    const latest =
        operationHistory[
            operationHistory.length - 1
        ];


    const operationName =
        formatOperationName(
            latest.operation
        );


    downloadCSV(
        latest.csv,
        `${slugify(
            operationName
        )}.csv`
    );

}


// ============================================================
// DOWNLOAD OPERATION FROM HISTORY
// ============================================================


function downloadOperation(
    index
) {


    const item =
        operationHistory[index];


    if (!item) {

        return;

    }


    const operationName =
        formatOperationName(
            item.operation
        );


    downloadCSV(
        item.csv,
        `${slugify(
            operationName
        )}.csv`
    );

}


// ============================================================
// ACTUAL BROWSER DOWNLOAD
// ============================================================


function downloadCSV(
    csv,
    filename
) {


    const blob =
        new Blob(
            [csv],
            {
                type:
                    "text/csv;charset=utf-8;"
            }
        );


    const url =
        URL.createObjectURL(
            blob
        );


    const link =
        document.createElement(
            "a"
        );


    link.href =
        url;


    link.download =
        filename;


    document.body.appendChild(
        link
    );


    link.click();


    document.body.removeChild(
        link
    );


    URL.revokeObjectURL(
        url
    );

}


// ============================================================
// UPDATE DATASET INFORMATION
// ============================================================


function updateDatasetInfo(
    csv
) {


    const rows =
        parseCSV(csv);


    if (
        rows.length === 0
    ) {

        return;

    }


    const columns =
        rows[0].length;


    const rowCount =
        Math.max(
            rows.length - 1,
            0
        );


    document.getElementById(
        "fileName"
    ).textContent =
        originalFileName;


    document.getElementById(
        "rowCount"
    ).textContent =
        rowCount.toLocaleString();


    document.getElementById(
        "columnCount"
    ).textContent =
        columns.toLocaleString();

}


// ============================================================
// FORMAT OPERATION NAME
// ============================================================


function formatOperationName(
    operation
) {


    const names = {

        "remove-duplicates":
            "Remove Duplicates",

        "handle-missing-values":
            "Handle Missing Values",

        "remove-empty-rows":
            "Remove Empty Rows",

        "remove-empty-columns":
            "Remove Empty Columns",

        "convert-data-types":
            "Convert Data Types",

        "trim-spaces":
            "Trim Spaces",

        "standardize-text":
            "Standardize Text",

        "remove-outliers":
            "Remove Outliers"

    };


    return (
        names[operation] ||
        operation
    );

}


// ============================================================
// SLUGIFY
// ============================================================


function slugify(
    text
) {

    return text
        .toLowerCase()
        .replace(
            /[^a-z0-9]+/g,
            "_"
        )
        .replace(
            /^_+|_+$/g,
            ""
        );

}


// ============================================================
// RESET APPLICATION
// ============================================================


function resetApplication() {


    const confirmed =
        confirm(
            "Are you sure you want to remove the current dataset and processing history?"
        );


    if (!confirmed) {

        return;

    }


    originalCSV = null;

    currentCSV = null;

    selectedFile = null;

    originalFileName =
        "dataset.csv";

    operationHistory = [];


    fileInput.value =
        "";


    fileInfo.textContent =
        "No file selected";


    datasetCard.style.display =
        "none";


    operationsCard.style.display =
        "none";


    historyCard.style.display =
        "none";


    resultCard.style.display =
        "none";


    closePreview();

}


// ============================================================
// LOADING
// ============================================================


function showLoading() {

    loading.style.display =
        "block";

}


function hideLoading() {

    loading.style.display =
        "none";

}


// ============================================================
// ERROR
// ============================================================


function showError(
    message
) {


    resultCard.style.display =
        "block";


    resultContent.innerHTML = `

        <div class="result-box">

            <p class="error">
                ✕ ${escapeHTML(message)}
            </p>

        </div>

    `;

}


// ============================================================
// CLOSE PREVIEW
// ============================================================


function closePreview() {

    previewModal.classList.remove(
        "show"
    );

}


// Close when clicking outside modal

previewModal.addEventListener(
    "click",
    function (event) {

        if (
            event.target ===
            previewModal
        ) {

            closePreview();

        }

    }
);


// ============================================================
// ESCAPE HTML
// ============================================================


function escapeHTML(
    value
) {


    const div =
        document.createElement(
            "div"
        );


    div.textContent =
        String(value);


    return div.innerHTML;

}