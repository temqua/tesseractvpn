import { clsx, type ClassValue } from 'clsx';
import { formatISO } from 'date-fns';
import { twMerge } from 'tailwind-merge';

export const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

export function debounce(func: Function, wait: number) {
	let timeoutId: number | null = null;

	return (...args: any[]) => {
		clearTimeout(timeoutId!);
		timeoutId = window.setTimeout(() => func(...args), wait);
	};
}

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export function isValidDate(date: Date | undefined) {
	if (!date) {
		return false;
	}
	return !isNaN(date.getTime());
}

export function formatISODate(date: string | number | Date) {
	return formatISO(date, {
		representation: 'date',
	});
}

export function downloadFile(filename: string, content: string, contentType = 'text/plain') {
	const url = URL.createObjectURL(new Blob([content], { type: contentType }));
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	link.click();
	URL.revokeObjectURL(url);
}
