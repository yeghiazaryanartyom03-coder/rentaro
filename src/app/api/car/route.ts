import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";

export async function GET(){
    try{
        const cars = await prisma.car.findMany({
            include: {
                images: true,
                seasonalRates: true,
                durationRates: true,
                addons: {
                    orderBy: {
                        createdAt: "asc",
                    },
                },
            },
        })
        return NextResponse.json(cars)
    }catch(error){
        console.error(error)

        return apiError("Something went wrong", 500)
    }
}
