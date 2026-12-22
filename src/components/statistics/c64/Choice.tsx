import React from "react";
import styles from "./c64.module.css";

interface Props<T extends string> {
    readonly value: T;
    readonly options: readonly { value: T, label: string }[];
    readonly onChange: (value: T) => void;
    readonly label?: string;
}

/** A row of options where one is chosen. */
export default function Choice<T extends string>({value, options, onChange, label}: Props<T>) {
    return (
        <div className={styles.choice} role="group" aria-label={label}>
            {options.map(option => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}>
                    {option.label}
                </button>
            ))}
        </div>
    );
}
