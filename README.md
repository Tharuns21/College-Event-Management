# College Event Management Web Page

A simple web page to publish and manage college events in one place. Students can see the events, register for them and check the event schedule. Admin can add, edit and delete events.

I made this as a mini project using only HTML, CSS and JavaScript (no framework, no backend).

## Features

Students
- View all events with date, time, venue and seats left
- Search events and filter by category (Technical, Cultural, Sports, Workshop, Seminar)
- Register for an event (name, roll number, email, phone, department, year)
- Form validation, duplicate registration check, and registration closes when seats are full
- Check and cancel own registrations using email

Admin
- Login with a PIN
- Add, edit and delete events
- Schedule page that shows events date-wise and warns if two events use the same venue at the same time
- See all registrations and download them as a CSV file

## Technologies used
- HTML5
- CSS3 (flexbox, grid)
- JavaScript (ES6)
- localStorage to save the data in the browser

## How to run
1. Download or clone this repository
2. Open `index.html` in any browser

```
git clone https://github.com/Tharuns21/college-event-management.git
```

Live demo: https://tharuns21.github.io/college-event-management/

## Admin login
Demo PIN is `1234`.

Since there is no backend, the data is stored only in the browser and the PIN is checked in JavaScript, so it is not real security. This is only for demo.

## Folder structure
```
college-event-management
|-- index.html
|-- style.css
|-- script.js
|-- README.md
```

## What I learned
- Handling forms and validation in JavaScript
- Updating the page dynamically using the DOM
- Storing data with localStorage
- Making a layout that works on both mobile and desktop

## Future improvements
- Connect to a backend (Java Spring Boot + MySQL) so data is shared between users
- Proper login for admin and students
- Send confirmation email after registration

## Author
Tharun S
B.Tech Information Technology, Global Institute of Engineering and Technology
GitHub: https://github.com/Tharuns21
LinkedIn: https://linkedin.com/in/tharun-s21
