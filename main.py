import io

import pandas as pd

from fastapi import FastAPI, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles


app = FastAPI(
    title="Data Cleaning API",
    description="CSV Data Cleaning and Validation Tool",
    version="1.0"
)


# ============================================================
# SERVE FRONTEND
# ============================================================

app.mount(
    "/static",
    StaticFiles(directory="frontend"),
    name="static"
)


@app.get("/")
async def home():

    return FileResponse(
        "frontend/index.html"
    )


# ============================================================
# DATA CLEANING FUNCTIONS
# ============================================================


def remove_duplicates(df):

    rows_before = len(df)

    df = df.drop_duplicates()

    rows_after = len(df)

    return df, rows_before, rows_after


def detect_missing_values(df):

    missing_count = df.isnull().sum()

    missing_percentage = (
        df.isnull().sum() / len(df)
    ) * 100

    missing_report = pd.DataFrame({

        "Missing Values": missing_count,

        "Percentage": missing_percentage.round(2)

    })

    return missing_report


def handle_missing_values(df):

    # Numeric columns → mean

    numeric_columns = (
        df.select_dtypes(
            include=["number"]
        ).columns
    )

    for col in numeric_columns:

        if df[col].isnull().any():

            df[col] = df[col].fillna(
                df[col].mean()
            )


    # Categorical columns → mode

    categorical_columns = (
        df.select_dtypes(
            include=["object"]
        ).columns
    )

    for col in categorical_columns:

        if df[col].isnull().any():

            mode = df[col].mode()

            if not mode.empty:

                df[col] = df[col].fillna(
                    mode[0]
                )


    return df


def remove_empty_rows(df):

    rows_before = len(df)

    df = df.dropna()

    rows_after = len(df)

    return df, rows_before, rows_after


def remove_empty_columns(df):

    columns_before = df.shape[1]

    df = df.dropna(
        axis=1,
        how="all"
    )

    columns_after = df.shape[1]

    return (
        df,
        columns_before,
        columns_after
    )


def convert_data_types(df):

    for column in df.columns:

        # Try numeric conversion

        try:

            converted = pd.to_numeric(
                df[column]
            )

            df[column] = converted

            continue

        except (ValueError, TypeError):

            pass


        # Try datetime conversion

        try:

            converted = pd.to_datetime(
                df[column]
            )

            df[column] = converted

            continue

        except (ValueError, TypeError):

            pass


    return df


def trim_spaces(df):

    text_columns = (
        df.select_dtypes(
            include=["object"]
        ).columns
    )

    for col in text_columns:

        df[col] = (
            df[col]
            .astype(str)
            .str.strip()
        )

    return df


def standardize_text(df):

    text_columns = (
        df.select_dtypes(
            include=["object"]
        ).columns
    )

    for col in text_columns:

        df[col] = (
            df[col]
            .astype(str)
            .str.strip()
            .str.title()
        )

    return df


def remove_outliers(df):

    rows_before = len(df)

    numeric_columns = (
        df.select_dtypes(
            include=["number"]
        ).columns
    )

    for col in numeric_columns:

        # Ignore columns with no useful values

        if df[col].dropna().empty:

            continue


        Q1 = df[col].quantile(0.25)

        Q3 = df[col].quantile(0.75)

        IQR = Q3 - Q1


        lower_limit = (
            Q1 - 1.5 * IQR
        )

        upper_limit = (
            Q3 + 1.5 * IQR
        )


        df = df[
            (df[col] >= lower_limit)
            &
            (df[col] <= upper_limit)
        ]


    rows_after = len(df)

    return (
        df,
        rows_before,
        rows_after
    )


def validate_data(df):

    validation_report = {}


    # Missing values

    validation_report["missing_values"] = (
        df.isnull()
        .sum()
        .to_dict()
    )


    # Duplicate rows

    validation_report["duplicate_rows"] = int(
        df.duplicated().sum()
    )


    # Data types

    validation_report["data_types"] = (
        df.dtypes
        .astype(str)
        .to_dict()
    )


    # Negative values

    negative_values = {}


    numeric_columns = (
        df.select_dtypes(
            include=["number"]
        ).columns
    )


    for col in numeric_columns:

        negative_values[col] = int(
            (df[col] < 0).sum()
        )


    validation_report[
        "negative_values"
    ] = negative_values


    return validation_report


# ============================================================
# HELPER FUNCTIONS
# ============================================================


def dataframe_to_csv(df):

    output = io.StringIO()

    df.to_csv(
        output,
        index=False
    )

    return output.getvalue()


def base_response(
    df,
    message,
    csv_data
):

    return {

        "message": message,

        "rows": len(df),

        "columns": len(df.columns),

        "csv": csv_data

    }


# ============================================================
# REMOVE DUPLICATES
# ============================================================


@app.post("/remove-duplicates")
async def remove_duplicates_api(
    file: UploadFile = File(...)
):

    contents = await file.read()

    df = pd.read_csv(
        io.BytesIO(contents)
    )


    df, rows_before, rows_after = (
        remove_duplicates(df)
    )


    csv_data = dataframe_to_csv(df)


    return {

        "message":
            "Duplicate rows removed successfully.",

        "rows_before":
            rows_before,

        "rows_after":
            rows_after,

        "rows_removed":
            rows_before - rows_after,

        "rows":
            len(df),

        "columns":
            len(df.columns),

        "csv":
            csv_data

    }


# ============================================================
# HANDLE MISSING VALUES
# ============================================================


@app.post("/handle-missing-values")
async def handle_missing_values_api(
    file: UploadFile = File(...)
):

    contents = await file.read()

    df = pd.read_csv(
        io.BytesIO(contents)
    )


    missing_before = int(
        df.isnull().sum().sum()
    )


    df = handle_missing_values(df)


    missing_after = int(
        df.isnull().sum().sum()
    )


    csv_data = dataframe_to_csv(df)


    return {

        "message":
            "Missing values handled successfully.",

        "missing_before":
            missing_before,

        "missing_after":
            missing_after,

        "values_handled":
            missing_before - missing_after,

        "rows":
            len(df),

        "columns":
            len(df.columns),

        "csv":
            csv_data

    }


# ============================================================
# REMOVE EMPTY ROWS
# ============================================================


@app.post("/remove-empty-rows")
async def remove_empty_rows_api(
    file: UploadFile = File(...)
):

    contents = await file.read()

    df = pd.read_csv(
        io.BytesIO(contents)
    )


    df, rows_before, rows_after = (
        remove_empty_rows(df)
    )


    csv_data = dataframe_to_csv(df)


    return {

        "message":
            "Empty rows removed successfully.",

        "rows_before":
            rows_before,

        "rows_after":
            rows_after,

        "rows_removed":
            rows_before - rows_after,

        "rows":
            len(df),

        "columns":
            len(df.columns),

        "csv":
            csv_data

    }


# ============================================================
# REMOVE EMPTY COLUMNS
# ============================================================


@app.post("/remove-empty-columns")
async def remove_empty_columns_api(
    file: UploadFile = File(...)
):

    contents = await file.read()

    df = pd.read_csv(
        io.BytesIO(contents)
    )


    df, columns_before, columns_after = (
        remove_empty_columns(df)
    )


    csv_data = dataframe_to_csv(df)


    return {

        "message":
            "Empty columns removed successfully.",

        "columns_before":
            columns_before,

        "columns_after":
            columns_after,

        "columns_removed":
            columns_before - columns_after,

        "rows":
            len(df),

        "columns":
            len(df.columns),

        "csv":
            csv_data

    }


# ============================================================
# CONVERT DATA TYPES
# ============================================================


@app.post("/convert-data-types")
async def convert_data_types_api(
    file: UploadFile = File(...)
):

    contents = await file.read()

    df = pd.read_csv(
        io.BytesIO(contents)
    )


    df = convert_data_types(df)


    csv_data = dataframe_to_csv(df)


    return {

        "message":
            "Data types converted successfully.",

        "data_types":
            df.dtypes
            .astype(str)
            .to_dict(),

        "rows":
            len(df),

        "columns":
            len(df.columns),

        "csv":
            csv_data

    }


# ============================================================
# TRIM SPACES
# ============================================================


@app.post("/trim-spaces")
async def trim_spaces_api(
    file: UploadFile = File(...)
):

    contents = await file.read()

    df = pd.read_csv(
        io.BytesIO(contents)
    )


    df = trim_spaces(df)


    csv_data = dataframe_to_csv(df)


    return {

        "message":
            "Extra spaces removed successfully.",

        "rows":
            len(df),

        "columns":
            len(df.columns),

        "csv":
            csv_data

    }


# ============================================================
# STANDARDIZE TEXT
# ============================================================


@app.post("/standardize-text")
async def standardize_text_api(
    file: UploadFile = File(...)
):

    contents = await file.read()

    df = pd.read_csv(
        io.BytesIO(contents)
    )


    df = standardize_text(df)


    csv_data = dataframe_to_csv(df)


    return {

        "message":
            "Text standardized successfully.",

        "rows":
            len(df),

        "columns":
            len(df.columns),

        "csv":
            csv_data

    }


# ============================================================
# REMOVE OUTLIERS
# ============================================================


@app.post("/remove-outliers")
async def remove_outliers_api(
    file: UploadFile = File(...)
):

    contents = await file.read()

    df = pd.read_csv(
        io.BytesIO(contents)
    )


    df, rows_before, rows_after = (
        remove_outliers(df)
    )


    csv_data = dataframe_to_csv(df)


    return {

        "message":
            "Outliers removed successfully.",

        "rows_before":
            rows_before,

        "rows_after":
            rows_after,

        "outliers_removed":
            rows_before - rows_after,

        "rows":
            len(df),

        "columns":
            len(df.columns),

        "csv":
            csv_data

    }


# ============================================================
# VALIDATE DATA
# ============================================================


@app.post("/validate-data")
async def validate_data_api(
    file: UploadFile = File(...)
):

    contents = await file.read()

    df = pd.read_csv(
        io.BytesIO(contents)
    )


    report = validate_data(df)


    return report