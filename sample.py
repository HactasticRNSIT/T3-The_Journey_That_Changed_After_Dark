# =========================================================
# NIGHTSHIELD AI — Updated Safe Route System
# =========================================================
#
# FEATURES
# ---------------------------------------------------------
# 1. Uses Karnataka transit database
# 2. Current location selection
# 3. Destination selection from database
# 4. Works only between 6 PM and 6 AM
# 5. AI Risk Score calculation
# 6. Shows safest route
# 7. Fixes EMPTY ROUTE issue
#
# REQUIRED FILE:
# karnataka_transit_dataset2.csv
#
# INSTALL:
# pip install pandas
#
# =========================================================

import pandas as pd
from datetime import datetime

# ---------------------------------------------------------
# LOAD DATABASE
# ---------------------------------------------------------

df = pd.read_csv("karnataka_transit_dataset2.csv")

# ---------------------------------------------------------
# NIGHT TIME CHECK
# ---------------------------------------------------------

def is_night_time():

    current_hour = datetime.now().hour

    if current_hour >= 18 or current_hour < 6:
        return True

    return False

# ---------------------------------------------------------
# SELECT CURRENT LOCATION
# ---------------------------------------------------------

def get_current_location():

    print("\n================================================")
    print("            SELECT CURRENT LOCATION")
    print("================================================")

    unique_sources = sorted(df["Source"].dropna().unique())

    for i, place in enumerate(unique_sources):
        print(f"{i+1}. {place}")

    while True:

        try:
            choice = int(input("\nSelect location number: "))

            if 1 <= choice <= len(unique_sources):
                return unique_sources[choice - 1]

            else:
                print("Invalid choice. Try again.")

        except:
            print("Please enter a valid number.")

# ---------------------------------------------------------
# SELECT DESTINATION
# ---------------------------------------------------------

def get_destination():

    print("\n================================================")
    print("             SELECT DESTINATION")
    print("================================================")

    unique_destinations = sorted(df["Destination"].dropna().unique())

    for i, place in enumerate(unique_destinations):
        print(f"{i+1}. {place}")

    while True:

        try:
            choice = int(input("\nSelect destination number: "))

            if 1 <= choice <= len(unique_destinations):
                return unique_destinations[choice - 1]

            else:
                print("Invalid choice. Try again.")

        except:
            print("Please enter a valid number.")

# ---------------------------------------------------------
# AI RISK SCORE CALCULATION
# ---------------------------------------------------------

def calculate_risk(row):

    risk_score = 0

    # Crime Rate
    risk_score += row["Crime_Rate"] * 5

    # Poor Lighting increases risk
    risk_score += (10 - row["Lighting_Score"]) * 4

    # Less Security increases risk
    risk_score += (6 - row["Security_Guards"]) * 3

    # CCTV absence increases risk
    if row["CCTV_Active"] == False:
        risk_score += 15

    # Crowd level analysis
    if row["Crowd_Level"] == "Low":
        risk_score += 20

    elif row["Crowd_Level"] == "Medium":
        risk_score += 10

    # Weather conditions
    if row["Weather"] == "Fog":
        risk_score += 10

    elif row["Weather"] == "Rain":
        risk_score += 8

    return round(risk_score, 2)

# ---------------------------------------------------------
# FIND ROUTES
# ---------------------------------------------------------

def find_routes(destination):

    routes = df[
        df["Destination"].astype(str).str.strip().str.lower()
        ==
        destination.strip().lower()
    ]

    return routes

# ---------------------------------------------------------
# DISPLAY ROUTES
# ---------------------------------------------------------

def display_routes(routes):

    if routes.empty:
        print("\nNo routes found in database.")
        return

    print("\n================================================")
    print("           NIGHTSHIELD AI ROUTES")
    print("================================================")

    safest_score = 999
    safest_route = None

    for index, row in routes.iterrows():

        risk_score = calculate_risk(row)

        print(f"\nRoute ID         : {row['Route_ID']}")
        print(f"Source           : {row['Source']}")
        print(f"Destination      : {row['Destination']}")
        print(f"Passenger Count  : {row['Passenger_Count']}")
        print(f"Crowd Level      : {row['Crowd_Level']}")
        print(f"Crime Rate       : {row['Crime_Rate']}")
        print(f"Lighting Score   : {row['Lighting_Score']}")
        print(f"Security Guards  : {row['Security_Guards']}")
        print(f"CCTV Active      : {row['CCTV_Active']}")
        print(f"Weather          : {row['Weather']}")

       # print(f"\nAI Risk Score    : {risk_score}/100")

        # Safety level
        if risk_score < 35:
            print("Safety Level     : SAFE")

        elif risk_score < 65:
            print("Safety Level     : MODERATE")

        else:
            print("Safety Level     : HIGH RISK")

        # Find safest route
        if risk_score < safest_score:
            safest_score = risk_score
            safest_route = row

    # -----------------------------------------------------
    # SAFEST ROUTE DISPLAY
    # -----------------------------------------------------

    print("\n================================================")
    print("         SAFEST ROUTE RECOMMENDATION")
    print("================================================")

    print(f"Route ID         : {safest_route['Route_ID']}")
    print(f"Source           : {safest_route['Source']}")
    print(f"Destination      : {safest_route['Destination']}")
    #print(f"Best Risk Score  : {(safest_score)}%")

    print("\nRecommended for safer night travel.")

# ---------------------------------------------------------
# MAIN PROGRAM
# ---------------------------------------------------------

print("================================================")
print("             NIGHTSHIELD AI SYSTEM")
print("================================================")

# Night restriction
if not is_night_time():

    print("\nThis system works only between 6 PM and 6 AM.")
    print("Night safety monitoring inactive.")

else:

    print("\nNight Monitoring Activated")

    # Current location
    source = get_current_location()

    print(f"\nCurrent Location : {source}")

    # Destination
    destination = get_destination()

    print(f"\nDestination      : {destination}")

    print("\nAnalyzing safest night routes...")

    # Find routes
    routes = find_routes(destination)

    # Display routes
    display_routes(routes)

    print("\nTravel Safely with NightShield AI")