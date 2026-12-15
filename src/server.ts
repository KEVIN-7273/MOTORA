console.log("MOTORA server executed");

import moment from "moment";

const currentTime = moment().format("YYYY-MM-DD HH:mm");
console.log("Current time:", currentTime);

const project: string = "MOTORA";
const categoryCount: number = 8;
console.log(`${project}: ${categoryCount} part categories`);
