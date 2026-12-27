import moment from "moment";

//various shared formatting functions

//returns a formatted date string based on timestamp, for example match time
export function formatDate(time: Date | string): string {
	const date = new Date(time)
	return date.toLocaleDateString("sv-SE", {
		weekday: 'long',
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	})
}

//make first letter capital
export function capitalize(value: string): string {
	//make first letter 
	if (value.length>0)
	{
		value = value[0].toUpperCase() + value.substring(1,value.length)
	}
	return value
}

/** Escapes text put into the HTML of a chart tooltip, such as team names that users can change. */
export function escapeHtml(text: string): string {
	return text
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;")
}

/**
 * Makes text safe inside an ECharts rich-text block (`{style|text}`). ECharts has no escape for
 * the closing brace, which would end the block early, so it is swapped for a look-alike.
 */
export function escapeRichText(text: string): string {
	return text.replace(/}/g, "\uFF5D")
}

/** The value of an <input type="datetime-local">, which is in the user's own time zone. */
export function toDateTimeInput(time: Date | string): string {
	return moment(time).format("YYYY-MM-DDTHH:mm");
}
